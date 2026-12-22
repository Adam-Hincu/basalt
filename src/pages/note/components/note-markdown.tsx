import type { Markdown } from "@/components/markdown";
import { pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ProgressView } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import { useIsFocused } from "expo-router";
import { startTransition, useEffect, useState } from "react";

import { loadNoteMarkdown } from "../load-note-markdown";

type Loaded = { Renderer: typeof Markdown; source: string };

/**
 * A note's content. It loads once the note is on screen: a note picked in the
 * sidebar opens on its chat, and this would slow that down for nothing.
 */
export function NoteMarkdown({ noteId }: { noteId: string }) {
  const { t } = useTranslation();
  const focused = useIsFocused();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const waiting = focused && !loaded;

  useEffect(() => {
    if (!waiting) return;
    let cancelled = false;
    void Promise.all([
      import("@/components/markdown"),
      loadNoteMarkdown(noteId),
    ]).then(([{ Markdown }, source]) => {
      if (cancelled) return;
      startTransition(() => setLoaded({ Renderer: Markdown, source }));
    });
    return () => {
      cancelled = true;
    };
  }, [noteId, waiting]);

  if (!loaded) {
    return (
      <ProgressView
        modifiers={[
          progressViewStyle("circular"),
          frame({ maxWidth: Infinity }),
          pad.y("xxxl"),
          accessibilityLabel(t("note.markdownLoading")),
        ]}
      />
    );
  }
  return <loaded.Renderer source={loaded.source} />;
}
