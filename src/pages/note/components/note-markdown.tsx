import type { MarkdownDocument } from "@/api/markdown";
import type { Markdown } from "@/components/markdown";
import { color, flexLeading, pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { loadNoteMarkdown } from "@/pages/note/load-note-markdown";
import { HStack, ProgressView, Spacer } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  progressViewStyle,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { startTransition, useEffect, useState } from "react";

type MarkdownRenderer = typeof Markdown;

export type NoteMarkdownProps = {
  noteId: string;
  /** Changes when the note's content does, to reload it. */
  version?: string;
};

function NoteMarkdownLoader() {
  const { t } = useTranslation();

  return (
    <HStack
      modifiers={[
        flexLeading,
        frame({ minWidth: 0, maxWidth: Infinity }),
        pad.y("xxxl"),
        accessibilityLabel(t("note.markdownLoading")),
      ]}
    >
      <Spacer />
      <ProgressView
        modifiers={[
          progressViewStyle("circular"),
          tint(color.secondaryLabel),
        ]}
      />
      <Spacer />
    </HStack>
  );
}

function afterNextPaint(callback: () => void) {
  let inner = 0;
  let timeout = 0;
  const outer = requestAnimationFrame(() => {
    inner = requestAnimationFrame(() => {
      timeout = setTimeout(callback, 0);
    });
  });

  return () => {
    cancelAnimationFrame(outer);
    cancelAnimationFrame(inner);
    clearTimeout(timeout);
  };
}

export function NoteMarkdown({ noteId, version }: NoteMarkdownProps) {
  const [Renderer, setRenderer] = useState<MarkdownRenderer | null>(null);
  const [document, setDocument] = useState<MarkdownDocument | null>(null);

  useEffect(() => {
    let cancelled = false;
    startTransition(() => {
      setRenderer(null);
      setDocument(null);
    });

    const cancelPaint = afterNextPaint(() => {
      void Promise.all([
        import("@/api/markdown"),
        import("@/components/markdown"),
        loadNoteMarkdown(noteId),
      ])
        .then(([{ parse }, { Markdown }, source]) => {
          if (cancelled) return;
          const next = source ? parse(source) : null;
          if (cancelled) return;
          startTransition(() => {
            setRenderer(() => Markdown);
            setDocument(next);
          });
        })
        .catch(() => {
          if (cancelled) return;
          startTransition(() => {
            setRenderer(null);
            setDocument(null);
          });
        });
    });

    return () => {
      cancelled = true;
      cancelPaint();
    };
  }, [noteId, version]);

  if (!Renderer || !document) {
    return <NoteMarkdownLoader />;
  }

  return <Renderer document={document} hosted={false} lazy />;
}
