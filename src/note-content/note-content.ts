import { findItem, type LibraryItem } from "@/library";
import { usesSampleData } from "@/placeholder/sample-data";
import { createStore, useStore } from "@/store";
import { useEffect } from "react";

import { accountNoteSource } from "./account-source";
import { placeholderNoteSource } from "./placeholder-source";
import type { NoteSource } from "./types";

const source: NoteSource = usesSampleData
  ? placeholderNoteSource
  : accountNoteSource;

export type NoteContent =
  | { status: "loading" }
  | { status: "ready"; markdown: string }
  | { status: "failed" };

export type NoteContents = Readonly<Record<string, NoteContent>>;

/** By note. Both of its sides use it: the note itself, and the chat about it. */
export const noteContentStore = createStore<NoteContents>({});

/** By note: which of its notes are in the store. */
const versions = new Map<string, string>();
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
  const version = findItem(id)?.generatedAt ?? "";
  const load = source
    .load(id)
    .catch(() => null)
    .then((markdown) => {
      loading.delete(id);
      // Generated or saved meanwhile.
      const now = noteContentStore.get()[id];
      if (now?.status === "ready") return now.markdown;
      versions.set(id, version);
      set(id, markdown === null ? { status: "failed" } : { status: "ready", markdown });
      return markdown;
    });
  loading.set(id, load);
  return load;
}

/** Keeps notes that were just generated. Throws if there is no room for them. */
export function saveNoteContent(id: string, generatedAt: string, markdown: string) {
  source.save({ id, generatedAt }, markdown);
  versions.set(id, generatedAt);
  set(id, { status: "ready", markdown });
}

/** Drops notes that were generated again on another iPhone, or are gone. */
export function forgetOldNotes(items: readonly LibraryItem[]) {
  for (const id of Object.keys(noteContentStore.get())) {
    const item = items.find((other) => other.id === id);
    // Older ones only: new notes are saved right before their item changes.
    const isOld = (versions.get(id) ?? "") < (item?.generatedAt ?? "");
    if (!item || (isOld && !loading.has(id))) forgetNoteContent(id);
  }
}

export function forgetNoteContent(id: string) {
  versions.delete(id);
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
