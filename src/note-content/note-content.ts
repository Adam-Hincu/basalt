import { createStore, useStore } from "@/store";
import { useEffect } from "react";

import { placeholderNoteSource } from "./placeholder-source";

/** A note's Markdown, or null if it cannot be reached. */
export type NoteSource = (id: string) => Promise<string | null>;

/** Swap this for the account's own to wire notes up. */
const source: NoteSource = placeholderNoteSource;

export type NoteContent =
  | { status: "loading" }
  | { status: "ready"; markdown: string }
  | { status: "failed" };

export type NoteContents = Readonly<Record<string, NoteContent>>;

/** By note. Both of its sides use it: the note itself, and the chat about it. */
export const noteContentStore = createStore<NoteContents>({});

const loading = new Map<string, Promise<string | null>>();

function set(id: string, content: NoteContent) {
  noteContentStore.set({ ...noteContentStore.get(), [id]: content });
}

/** Loads it unless it is there already. Also to try again. */
export function loadNoteContent(id: string): Promise<string | null> {
  const known = noteContentStore.get()[id];
  if (known?.status === "ready") return Promise.resolve(known.markdown);

  const running = loading.get(id);
  if (running) return running;

  set(id, { status: "loading" });
  const load = source(id)
    .catch(() => null)
    .then((markdown) => {
      loading.delete(id);
      // Generated or saved meanwhile.
      const now = noteContentStore.get()[id];
      if (now?.status === "ready") return now.markdown;
      set(id, markdown === null ? { status: "failed" } : { status: "ready", markdown });
      return markdown;
    });
  loading.set(id, load);
  return load;
}

export function saveNoteContent(id: string, markdown: string) {
  set(id, { status: "ready", markdown });
}

export function forgetNoteContent(id: string) {
  const { [id]: _forgotten, ...others } = noteContentStore.get();
  noteContentStore.set(others);
}

const nothingYet: NoteContent = { status: "loading" };

/** Loads it once `wanted`. */
export function useNoteContent(id: string, wanted = true): NoteContent {
  const content = useStore(noteContentStore, (contents) => contents[id]);
  const missing = wanted && !content;

  useEffect(() => {
    if (missing) void loadNoteContent(id);
  }, [id, missing]);

  return content ?? nothingYet;
}
