import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import trash from "@/pages/shared/placeholder-data/trash/index.json";
import { outcomes } from "@/placeholder/outcomes";
import { wait } from "@/placeholder/wait";

import type { LibraryItem, LibraryKind, LibrarySource } from "./types";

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

export const PLACEHOLDER_ITEMS: readonly LibraryItem[] = [
  ...fromPlaceholder(notes, "note"),
  ...fromPlaceholder(drafts, "recording"),
  ...fromPlaceholder(trash, "note", true),
].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));

/** Sample notes and recordings. Changes are kept until the app quits. */
export const placeholderLibrarySource: LibrarySource = {
  saved: () => PLACEHOLDER_ITEMS,
  load: async () => PLACEHOLDER_ITEMS,
  async change() {
    if (outcomes.get().library === "works") return true;
    await wait(600);
    return false;
  },
};
