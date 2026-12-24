import { usesSampleData } from "@/placeholder/sample-data";
import { createStore, useStore } from "@/store";

import { accountLibrarySource } from "./account-source";
import { placeholderLibrarySource } from "./placeholder-source";
import { applyChange, newestFirst } from "./sync";
import type { LibraryChange, LibraryItem, LibrarySource } from "./types";

const source: LibrarySource = usesSampleData
  ? placeholderLibrarySource
  : accountLibrarySource;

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

let loading = 0;

/** Asks for the latest. Without a connection, what is there stays. */
export async function loadLibrary() {
  const id = ++loading;
  const { items: known, status } = libraryStore.get();
  // An empty library that is up to date already says so while it looks again.
  if (known.length === 0 && status !== "ready") set({ status: "loading" });
  const items = await source.load();
  if (id !== loading) return;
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

/** Another account's library. What is open stays open if it is there too. */
export function showLibrary(items: readonly LibraryItem[] | null) {
  loading += 1;
  const { activeId } = libraryStore.get();
  const stillThere = items?.some((item) => item.id === activeId && !item.trashed);
  set({
    status: items ? "ready" : "loading",
    items: items ?? [],
    activeId: stillThere ? activeId : newest(items ?? []),
  });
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
async function change(what: LibraryChange, activeId?: () => string | null) {
  const before = libraryStore.get();
  set({ items: applyChange(before.items, what) });
  if (activeId) set({ activeId: activeId() });
  if (await source.change(what)) return true;

  // Only the items it was about: others may have changed since.
  const affected = (item: LibraryItem) =>
    what.type === "emptyTrash" ? item.trashed : item.id === what.id;
  const now = libraryStore.get();
  const restored = before.items.filter(affected);
  const ids = new Set(restored.map((item) => item.id));
  set({
    items: [...now.items.filter((item) => !ids.has(item.id)), ...restored].sort(
      newestFirst,
    ),
  });
  return false;
}

export const setPinned = (id: string, pinned: boolean) =>
  change({ type: "pin", id, pinned });

export const renameItem = (id: string, title: string) =>
  change({ type: "rename", id, title });

/** The newest note takes its place if it was on the main screen. */
export const trashItem = (id: string) =>
  change({ type: "trash", id }, () => {
    const { items, activeId } = libraryStore.get();
    return activeId === id ? newest(items) : activeId;
  });

export const recoverItem = (id: string) =>
  change({ type: "recover", id }, () => libraryStore.get().activeId ?? id);

export const deleteItem = (id: string) => change({ type: "delete", id });

export const emptyTrash = () => change({ type: "emptyTrash" });

/** Puts a new recording at the top. */
export function addRecording(
  recording: Pick<LibraryItem, "id" | "title" | "audioUri" | "audioDurationMs">,
) {
  const item: LibraryItem = {
    ...recording,
    kind: "recording",
    description: "",
    date: new Date().toISOString(),
    pinned: false,
    trashed: false,
  };
  const { status, items, activeId } = libraryStore.get();
  // A first recording is something to show, whatever the library was doing.
  set({ status: items.length > 0 ? status : "ready" });
  void change({ type: "add", id: item.id, item }, () => activeId ?? item.id);
}

/** Its notes are there: from now on it is a note. */
export const becomeNote = (
  id: string,
  notes: { title: string; description: string; generatedAt: string },
) => void change({ type: "generated", id, ...notes });

/** Back to a recording, to generate its notes again. */
export const becomeRecording = (id: string) => void change({ type: "again", id });
