import type { LibraryItem } from "@/library";

export type NoteSource = {
  /** A note's Markdown, or null if it cannot be reached. */
  load: (id: string) => Promise<string | null>;
  /** Keeps notes that were just generated. Throws if there is no room. */
  save: (item: Pick<LibraryItem, "id" | "generatedAt">, markdown: string) => void;
};
