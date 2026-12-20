import { useSyncExternalStore } from "react";

import { fileStorage } from "./storage";
import { createNotesStore } from "./store";
import type { Note } from "./types";

export const notes = createNotesStore(fileStorage);

export type { NewDraft, Note, NoteGeneration, NoteKind } from "./types";
export { parseResult } from "./result";
export { TRASH_RETENTION_DAYS } from "./store";

/** Every note, newest first. Re-renders on any change. */
export function useAllNotes(): readonly Note[] {
  return useSyncExternalStore(notes.subscribe, notes.getSnapshot, notes.getSnapshot);
}

export function useNote(id: string | undefined): Note | undefined {
  const all = useAllNotes();
  return id ? all.find((note) => note.id === id) : undefined;
}
