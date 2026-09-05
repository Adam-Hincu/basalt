import type { LibraryIndexItem } from "@/api/library";
import type { NoteListItem } from "./notes-list";

export function noteListItemsFromIndex(
  items: readonly LibraryIndexItem[],
): NoteListItem[] {
  return items.map((item) => ({
    id: item.id,
    title: item.title,
    description: item.preview,
    date: item.updatedAt,
    pinned: item.pinned,
  }));
}
