import { loadNote, updateNote } from "@/api/audio/recordings";
import { notifyNoteCatalogChanged } from "@/api/audio/note-catalog-events";

import type { GenerateWithMediaResult } from "./types";

export type ApplyGenerationOutcome = "applied" | "skipped" | "missing";

/** Writes Gemini title/markdown into the note sidecar when fields are still empty. */
export function applyGenerationResultToNote(
  noteId: string,
  result: GenerateWithMediaResult,
): ApplyGenerationOutcome {
  const note = loadNote(noteId);
  if (!note) {
    return "missing";
  }

  const needsTitle = !note.title?.trim();
  const needsMarkdown = !note.markdown?.trim();
  if (!needsTitle && !needsMarkdown) {
    return "skipped";
  }

  const patch: { title?: string; markdown?: string } = {};
  if (needsTitle) {
    patch.title = result.title.trim();
  }
  if (needsMarkdown) {
    patch.markdown = result.markdown.trim();
  }

  updateNote(noteId, patch);
  notifyNoteCatalogChanged();
  return "applied";
}
