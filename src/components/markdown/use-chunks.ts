import type { MarkdownBlock } from "@/api/markdown";
import { startTransition, useEffect, useMemo, useState } from "react";

const CHUNK_SIZE = 6;
/** Chunks shown at once: enough to fill a screen. */
const FIRST_CHUNKS = 2;
/** In ms, between chunks: about two frames, so touches and scrolling go first. */
const PAUSE = 32;

/** Splits blocks into chunks, and hands them out a chunk at a time. */
export function useChunks(blocks: readonly MarkdownBlock[]) {
  const all = useMemo(() => {
    const chunks: (readonly MarkdownBlock[])[] = [];
    for (let start = 0; start < blocks.length; start += CHUNK_SIZE) {
      chunks.push(blocks.slice(start, start + CHUNK_SIZE));
    }
    return chunks;
  }, [blocks]);
  const [count, setCount] = useState(FIRST_CHUNKS);
  const total = all.length;

  useEffect(() => {
    if (count >= total) return;
    const timeout = setTimeout(() => {
      startTransition(() => setCount(count + 1));
    }, PAUSE);
    return () => clearTimeout(timeout);
  }, [count, total]);

  const chunks = useMemo(() => all.slice(0, count), [all, count]);
  return { chunks, total };
}
