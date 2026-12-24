import type { Markdown } from "@/components/markdown";
import { ContentUnavailable } from "@/components/ui/empty-state";
import { Spinner } from "@/components/ui/spinner";
import { pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { loadNoteContent, useNoteContent } from "@/note-content";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { useIsFocused } from "expo-router";
import { startTransition, useEffect, useState } from "react";

type Renderer = typeof Markdown;

type NoteMarkdownProps = {
  noteId: string;
  onGenerateAgain: () => void;
};

/**
 * A note's content. It is drawn once the note is on screen: a note picked in the
 * sidebar opens on its chat, and this would slow that down for nothing.
 */
export function NoteMarkdown({ noteId, onGenerateAgain }: NoteMarkdownProps) {
  const { t } = useTranslation();
  const focused = useIsFocused();
  const content = useNoteContent(noteId, focused);
  const [loaded, setLoaded] = useState<{ Renderer: Renderer } | null>(null);
  const waiting = focused && !loaded;

  useEffect(() => {
    if (!waiting) return;
    let cancelled = false;
    void import("@/components/markdown").then(({ Markdown }) => {
      if (!cancelled) startTransition(() => setLoaded({ Renderer: Markdown }));
    });
    return () => {
      cancelled = true;
    };
  }, [waiting]);

  if (content.status === "failed") {
    return (
      <ContentUnavailable
        title={t("note.failed.title")}
        description={t("note.failed.description")}
        systemImage="exclamationmark.triangle"
        action={{
          label: t("actions.tryAgain"),
          onPress: () => void loadNoteContent(noteId),
        }}
      />
    );
  }
  if (content.status === "loading" || !loaded) {
    return (
      <Spinner
        label={t("note.markdownLoading")}
        modifiers={[frame({ maxWidth: Infinity }), pad.y("xxxl")]}
      />
    );
  }
  if (!content.markdown.trim()) {
    return (
      <ContentUnavailable
        title={t("note.blank.title")}
        description={t("note.blank.description")}
        systemImage="doc.text"
        action={{ label: t("note.blank.action"), onPress: onGenerateAgain }}
      />
    );
  }
  return <loaded.Renderer source={content.markdown} />;
}
