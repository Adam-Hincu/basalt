import type { Markdown } from "@/components/markdown";
import { useEffect, useState } from "react";

type MarkdownRenderer = typeof Markdown;

let loaded: MarkdownRenderer | null = null;

/** Loaded on first use, like the note's own Markdown, then kept. */
export function useMarkdownRenderer() {
  const [Renderer, setRenderer] = useState<MarkdownRenderer | null>(
    () => loaded,
  );

  useEffect(() => {
    if (loaded) return;
    let cancelled = false;
    void import("@/components/markdown").then(({ Markdown }) => {
      loaded = Markdown;
      if (!cancelled) setRenderer(() => Markdown);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return Renderer;
}
