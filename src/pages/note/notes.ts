import placeholder from "@/pages/home/place-holder.json";
import type { Note } from "./types";

export const PLACEHOLDER_NOTE_ID = placeholder.id;

const notes: readonly Note[] = [placeholder];

/** Load every note (list + detail fields). */
export function loadNotes(): Note[] {
  return [...notes];
}

/** Load a single note by id, or `undefined` if it does not exist. */
export function loadNote(id: string | undefined): Note | undefined {
  if (!id) {
    return undefined;
  }

  return notes.find((note) => note.id === id);
}
