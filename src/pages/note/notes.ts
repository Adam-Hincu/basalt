import { findFile } from "@/api/files";
import type { Note } from "./types";

const RECORDINGS_DIR = "recordings";
const AUDIO_EXTENSION = ".m4a";

export { listNotes, loadNote, updateNote } from "@/api/audio";

function looksLikeUri(value: string): boolean {
  return (
    value.startsWith("file:") ||
    value.startsWith("http://") ||
    value.startsWith("https://") ||
    value.startsWith("content:") ||
    value.startsWith("/")
  );
}

function recordingFileName(note: Note): string {
  const linked = note.audio?.trim();
  const raw = linked ? (linked.split(/[/\\]/).pop() ?? linked) : note.id;
  return raw.toLowerCase().endsWith(AUDIO_EXTENSION)
    ? raw
    : `${raw}${AUDIO_EXTENSION}`;
}

/** Resolves a playable file URI from a note’s linked recording. */
export function noteAudioUri(note: Note): string | null {
  const audio = note.audio?.trim() || null;
  if (audio && looksLikeUri(audio)) {
    return audio;
  }

  return findFile({
    path: RECORDINGS_DIR,
    name: recordingFileName(note),
  })?.uri ?? null;
}
