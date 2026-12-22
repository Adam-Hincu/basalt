import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import trash from "@/pages/shared/placeholder-data/trash/index.json";
import { useSyncExternalStore } from "react";

/** A recording becomes a note once its notes are generated. */
export type LibraryKind = "note" | "recording";

export type LibraryItem = {
  id: string;
  kind: LibraryKind;
  title: string;
  description: string;
  /** ISO 8601. */
  date: string;
  audioDurationMs: number;
  pinned: boolean;
  trashed: boolean;
};

type Library = {
  /** Newest first. */
  items: readonly LibraryItem[];
  /** The item on the main screen, highlighted in the sidebar. */
  activeId: string | null;
};

type Placeholder = Pick<LibraryItem, "id" | "title" | "description" | "date"> &
  Partial<LibraryItem>;

function fromPlaceholder(
  items: readonly Placeholder[],
  kind: LibraryKind,
  trashed = false,
): LibraryItem[] {
  return items.map((item) => ({
    audioDurationMs: 0,
    pinned: false,
    ...item,
    kind,
    trashed,
  }));
}

function newestFirst(items: LibraryItem[]) {
  return items.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

function newest(items: readonly LibraryItem[]) {
  const kept = items.filter((item) => !item.trashed);
  return (kept.find((item) => item.kind === "note") ?? kept[0])?.id ?? null;
}

const initialItems = newestFirst([
  ...fromPlaceholder(notes, "note"),
  ...fromPlaceholder(drafts, "recording"),
  ...fromPlaceholder(trash, "note", true),
]);

let library: Library = {
  items: initialItems,
  activeId: newest(initialItems),
};
const listeners = new Set<() => void>();

function set(next: Partial<Library>) {
  library = { ...library, ...next };
  for (const listener of listeners) listener();
}

function update(id: string, change: Partial<LibraryItem>) {
  return library.items.map((item) =>
    item.id === id ? { ...item, ...change } : item,
  );
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getItems = () => library.items;
const getActiveId = () => library.activeId;

/** Notes, recordings, and the trash. Placeholder data, kept until the app quits. */
export function useLibraryItems() {
  return useSyncExternalStore(subscribe, getItems);
}

export function useActiveId() {
  return useSyncExternalStore(subscribe, getActiveId);
}

export function useActiveItem(): LibraryItem | null {
  const items = useLibraryItems();
  const activeId = useActiveId();
  return items.find((item) => item.id === activeId) ?? null;
}

export function openItem(id: string) {
  if (id !== library.activeId) set({ activeId: id });
}

export function setPinned(id: string, pinned: boolean) {
  set({ items: update(id, { pinned }) });
}

export function renameItem(id: string, title: string) {
  set({ items: update(id, { title }) });
}

/** The newest note takes its place if it was on the main screen. */
export function trashItem(id: string) {
  const items = update(id, { trashed: true, pinned: false });
  set({
    items,
    activeId: library.activeId === id ? newest(items) : library.activeId,
  });
}

export function recoverItem(id: string) {
  const items = update(id, { trashed: false });
  set({ items, activeId: library.activeId ?? id });
}

export function deleteItem(id: string) {
  set({ items: library.items.filter((item) => item.id !== id) });
}

export function emptyTrash() {
  set({ items: library.items.filter((item) => !item.trashed) });
}
