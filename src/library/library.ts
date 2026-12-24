import { createStore, useStore } from "@/store";

import { placeholderLibrarySource } from "./placeholder-source";
import type { LibraryChange, LibraryItem, LibrarySource } from "./types";

/** Swap this for the account's own to wire the library up. */
const source: LibrarySource = placeholderLibrarySource;

export type LibraryStatus =
  /** The first time, with nothing to show yet. */
  | "loading"
  | "ready"
  /** Nothing to show, and it cannot be reached. */
  | "failed"
  /** Shows what this iPhone has. */
  | "offline";

export type Library = {
  status: LibraryStatus;
  /** Newest first. */
  items: readonly LibraryItem[];
  /** The item on the main screen, highlighted in the sidebar. */
  activeId: string | null;
};

function newest(items: readonly LibraryItem[]) {
  const kept = items.filter((item) => !item.trashed);
  return (kept.find((item) => item.kind === "note") ?? kept[0])?.id ?? null;
}

function initialLibrary(): Library {
  const items = source.saved();
  return {
    status: items ? "ready" : "loading",
    items: items ?? [],
    activeId: newest(items ?? []),
  };
}

export const libraryStore = createStore<Library>(initialLibrary());

function set(next: Partial<Library>) {
  libraryStore.set({ ...libraryStore.get(), ...next });
}

function update(id: string, change: Partial<LibraryItem>) {
  set({
    items: libraryStore
      .get()
      .items.map((item) => (item.id === id ? { ...item, ...change } : item)),
  });
}

/** Asks for the latest. Without a connection, what is there stays. */
export async function loadLibrary() {
  if (libraryStore.get().items.length === 0) set({ status: "loading" });
  const items = await source.load();
  const { items: shown, activeId } = libraryStore.get();
  if (!items) {
    set({ status: shown.length > 0 ? "offline" : "failed" });
    return;
  }
  const stillThere = items.some((item) => item.id === activeId && !item.trashed);
  set({
    status: "ready",
    items,
    activeId: stillThere ? activeId : newest(items),
  });
}

/** The library again as it was when the app started. For the development tools. */
export function resetLibrary() {
  libraryStore.set(initialLibrary());
}

export const useLibraryStatus = () => useStore(libraryStore, (state) => state.status);

export const useLibraryItems = () => useStore(libraryStore, (state) => state.items);

export const useActiveId = () => useStore(libraryStore, (state) => state.activeId);

export const useActiveItem = (): LibraryItem | null =>
  useStore(
    libraryStore,
    ({ items, activeId }) => items.find((item) => item.id === activeId) ?? null,
  );

export const findItem = (id: string) =>
  libraryStore.get().items.find((item) => item.id === id);

export function openItem(id: string) {
  if (id !== libraryStore.get().activeId) set({ activeId: id });
}

/**
 * Shows a change at once, and takes it back if it does not get through. Resolves
 * to whether it did.
 */
async function change(what: LibraryChange, apply: () => void) {
  const before = libraryStore.get();
  apply();
  if (await source.change(what)) return true;

  // Only the items it was about: others may have changed since.
  const affected = (item: LibraryItem) =>
    what.type === "emptyTrash" ? item.trashed : item.id === what.id;
  const now = libraryStore.get();
  const restored = before.items.filter(affected);
  const ids = new Set(restored.map((item) => item.id));
  set({
    items: [...now.items.filter((item) => !ids.has(item.id)), ...restored].sort(
      (a, b) => Date.parse(b.date) - Date.parse(a.date),
    ),
  });
  return false;
}

export const setPinned = (id: string, pinned: boolean) =>
  change({ type: "pin", id, pinned }, () => update(id, { pinned }));

export const renameItem = (id: string, title: string) =>
  change({ type: "rename", id, title }, () => update(id, { title }));

/** The newest note takes its place if it was on the main screen. */
export const trashItem = (id: string) =>
  change({ type: "trash", id }, () => {
    update(id, { trashed: true, pinned: false });
    const { items, activeId } = libraryStore.get();
    if (activeId === id) set({ activeId: newest(items) });
  });

export const recoverItem = (id: string) =>
  change({ type: "recover", id }, () => {
    update(id, { trashed: false });
    set({ activeId: libraryStore.get().activeId ?? id });
  });

export const deleteItem = (id: string) =>
  change({ type: "delete", id }, () =>
    set({ items: libraryStore.get().items.filter((item) => item.id !== id) }),
  );

export const emptyTrash = () =>
  change({ type: "emptyTrash" }, () =>
    set({ items: libraryStore.get().items.filter((item) => !item.trashed) }),
  );

/** Puts a new recording at the top. Returns its id. */
export function addRecording(recording: {
  title: string;
  audioUri: string;
  audioDurationMs: number;
}) {
  const now = new Date();
  const id = `recording-${now.getTime()}`;
  const { items, activeId } = libraryStore.get();
  set({
    // A first recording is something to show, whatever the library was doing.
    status: items.length > 0 ? libraryStore.get().status : "ready",
    items: [
      {
        ...recording,
        id,
        kind: "recording",
        description: "",
        date: now.toISOString(),
        pinned: false,
        trashed: false,
      },
      ...items,
    ],
    activeId: activeId ?? id,
  });
  return id;
}

/** Its notes are there: from now on it is a note. */
export const becomeNote = (id: string) => update(id, { kind: "note" });

/** Back to a recording, to generate its notes again. */
export const becomeRecording = (id: string) => update(id, { kind: "recording" });
