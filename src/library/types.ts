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
  /** Where the audio is on this iPhone. Placeholder items have none. */
  audioUri?: string;
  pinned: boolean;
  trashed: boolean;
};

/** Changes one item, or empties the trash. False if it did not get through. */
export type LibraryChange =
  | { type: "rename"; id: string; title: string }
  | { type: "pin"; id: string; pinned: boolean }
  | { type: "trash"; id: string }
  | { type: "recover"; id: string }
  | { type: "delete"; id: string }
  | { type: "emptyTrash" };

/**
 * Where notes and recordings are kept. `library.ts` names the one in use: the
 * account's own goes there, and nothing in the UI changes.
 */
export type LibrarySource = {
  /** What this iPhone still has from last time. Null on the first launch. */
  saved: () => readonly LibraryItem[] | null;
  /** The latest, or null if it cannot be reached. */
  load: () => Promise<readonly LibraryItem[] | null>;
  change: (change: LibraryChange) => Promise<boolean>;
};
