import type { LibraryChange, LibraryItem } from "./types";

/** What the server has of an item. The audio is not part of it. */
export type SyncedItem = Omit<LibraryItem, "audioUri">;

export type SyncedField =
  | "title"
  | "description"
  | "kind"
  | "pinned"
  | "trashed"
  /** The notes themselves, and when they were generated. */
  | "content";

/** What the server does not know yet, by item. */
export type PendingChange =
  | { type: "add" }
  | { type: "update"; fields: readonly SyncedField[] }
  | { type: "delete" };

export type Pending = Readonly<Record<string, PendingChange>>;

export const newestFirst = (a: LibraryItem, b: LibraryItem) =>
  Date.parse(b.date) - Date.parse(a.date);

/** The items after a change. */
export function applyChange(
  items: readonly LibraryItem[],
  change: LibraryChange,
): readonly LibraryItem[] {
  const update = (next: Partial<LibraryItem>) =>
    items.map((item) =>
      "id" in change && item.id === change.id ? { ...item, ...next } : item,
    );

  switch (change.type) {
    case "rename":
      return update({ title: change.title });
    case "pin":
      return update({ pinned: change.pinned });
    case "trash":
      return update({ trashed: true, pinned: false });
    case "recover":
      return update({ trashed: false });
    case "delete":
      return items.filter((item) => item.id !== change.id);
    case "emptyTrash":
      return items.filter((item) => !item.trashed);
    case "add":
      return [change.item, ...items.filter((item) => item.id !== change.id)];
    case "generated":
      return update({
        kind: "note",
        title: change.title,
        description: change.description,
        generatedAt: change.generatedAt,
      });
    case "again":
      return update({ kind: "recording" });
  }
}

const changedFields: Partial<
  Record<LibraryChange["type"], readonly SyncedField[]>
> = {
  rename: ["title"],
  pin: ["pinned"],
  trash: ["trashed", "pinned"],
  recover: ["trashed"],
  generated: ["kind", "title", "description", "content"],
  again: ["kind"],
};

/** What is left to send after a change. `items` are from before it. */
export function queueChange(
  pending: Pending,
  items: readonly LibraryItem[],
  change: LibraryChange,
): Pending {
  if (change.type === "add") return { ...pending, [change.id]: { type: "add" } };

  if (change.type === "delete" || change.type === "emptyTrash") {
    const next: Record<string, PendingChange> = { ...pending };
    for (const item of items) {
      const gone =
        change.type === "delete" ? item.id === change.id : item.trashed;
      // Even one that was never sent: it may be on its way right now.
      if (gone) next[item.id] = { type: "delete" };
    }
    return next;
  }

  const before = pending[change.id];
  // A new item is sent whole, with whatever changed since.
  if (before?.type === "add") return { ...pending, [change.id]: { type: "add" } };
  if (before?.type === "delete") return pending;
  const fields = new Set([
    ...(before?.fields ?? []),
    ...(changedFields[change.type] ?? []),
  ]);
  return { ...pending, [change.id]: { type: "update", fields: [...fields] } };
}

/**
 * The server's items, with what it does not know yet on top. `removed` were
 * deleted from another iPhone.
 */
export function mergeItems(
  local: readonly LibraryItem[],
  server: readonly SyncedItem[],
  pending: Pending,
): { items: readonly LibraryItem[]; removed: readonly LibraryItem[] } {
  const mine = new Map(local.map((item) => [item.id, item]));
  const theirs = new Set(server.map((item) => item.id));
  const items: LibraryItem[] = [];

  for (const item of server) {
    const change = pending[item.id];
    if (change?.type === "delete") continue;
    const here = mine.get(item.id);
    if (here && change?.type === "add") {
      items.push(here);
      continue;
    }
    const merged: LibraryItem = { ...item, audioUri: here?.audioUri };
    if (here && change?.type === "update") {
      for (const field of change.fields) {
        if (field === "content") merged.generatedAt = here.generatedAt;
        else Object.assign(merged, { [field]: here[field] });
      }
    }
    items.push(merged);
  }

  const removed: LibraryItem[] = [];
  for (const item of local) {
    if (theirs.has(item.id)) continue;
    if (pending[item.id]?.type === "add") items.push(item);
    else removed.push(item);
  }
  return { items: items.sort(newestFirst), removed };
}
