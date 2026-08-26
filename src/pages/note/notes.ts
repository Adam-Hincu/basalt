import { fileNameFromPath, findNoteAudioFile } from "@/api/audio";
import type { Note } from "./types";

export { loadNoteAsync, loadNoteMarkdownAsync, loadNoteShellAsync } from "@/api/audio";

function looksLikeUri(value: string): boolean {
  return (
    value.startsWith("file:") ||
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("content:") ||
    value.startsWith("/")
  );
}

/** Resolves a playable file URI from a note’s linked recording. */
export function noteAudioUri(note: Note): string | null {
  const audio = note.audio?.trim() || null;
  if (!audio) {
    return null;
  }

  if (looksLikeUri(audio)) {
    return audio;
  }

  return findNoteAudioFile(fileNameFromPath(audio))?.uri ?? null;
}
