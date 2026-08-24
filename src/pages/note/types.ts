import type { NoteRecord } from "@/api/audio";

export type Note = NoteRecord;

/** Prefer generated title; fall back to the recording file name. */
export function noteTitle(note: Pick<Note, "title" | "recording-file-name">): string {
  const title = note.title?.trim();
  return title || note["recording-file-name"];
}
