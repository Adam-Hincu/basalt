import { notes, useAllNotes, type Note } from "@/api/notes";
import { selection, tapLight } from "@/haptics";
import { useMemo } from "react";

import type { NoteListItem, NotesListActions } from "./notes-list";

export type NotesFilter = "notes" | "drafts" | "trash";

function matches(note: Note, filter: NotesFilter) {
  if (filter === "trash") return note.trashedAt != null;
  if (note.trashedAt != null) return false;
  return filter === "notes" ? note.kind === "note" : note.kind === "draft";
}

function toItem(note: Note): NoteListItem {
  return {
    id: note.id,
    title: note.title,
    description: note.description,
    date: note.createdAt,
    pinned: note.pinned,
    trashed: note.trashedAt != null,
    durationMs: note.durationMs,
    status:
      note.generation?.state === "running"
        ? "generating"
        : note.generation?.state === "failed"
          ? "failed"
          : undefined,
  };
}

/** Rows for one of the lists, kept in sync with the store. */
export function useNoteItems(filter: NotesFilter): readonly NoteListItem[] {
  const all = useAllNotes();
  return useMemo(() => all.filter((note) => matches(note, filter)).map(toItem), [all, filter]);
}

/** Swipe actions backed by the store. */
export function noteActions(filter: NotesFilter): NotesListActions {
  if (filter === "trash") {
    return {
      onRecover: (id) => {
        tapLight();
        notes.recover(id);
      },
      onDelete: (id) => {
        tapLight();
        notes.deleteForever(id);
      },
    };
  }
  return {
    onPin: (id) => {
      selection();
      const note = notes.get(id);
      if (note) notes.setPinned(id, !note.pinned);
    },
    onDelete: (id) => {
      tapLight();
      notes.trash(id);
    },
  };
}
