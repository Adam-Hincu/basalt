import type { LibraryIndexItem } from "@/api/library";
import { useEffect, useState } from "react";
import { noteListItemsFromIndex } from "./from-library";
import type { NoteListItem } from "./notes-list";

export function useLibraryList(
  load: () => Promise<readonly LibraryIndexItem[]>,
): NoteListItem[] {
  const [items, setItems] = useState<NoteListItem[]>([]);

  useEffect(() => {
    let active = true;
    void load().then((rows) => {
      if (active) setItems(noteListItemsFromIndex(rows));
    });
    return () => {
      active = false;
    };
  }, [load]);

  return items;
}
