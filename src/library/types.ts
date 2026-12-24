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
  /** Where the audio is on this iPhone. Only the one that recorded it has it. */
  audioUri?: string;
  /** When its notes were generated, ISO 8601. They are kept on their own. */
  generatedAt?: string;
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
  | { type: "emptyTrash" }
  | { type: "add"; id: string; item: LibraryItem }
  /** Its notes are there. */
  | {
      type: "generated";
      id: string;
      title: string;
      description: string;
      generatedAt: string;
    }
  /** Back to a recording, to generate its notes again. */
  | { type: "again"; id: string };

/** Where notes and recordings are kept: the account, or the samples. */
export type LibrarySource = {
  /** What this iPhone still has from last time. Null if it never had any. */
  saved: () => readonly LibraryItem[] | null;
  /** The latest, or null if it cannot be reached. */
  load: () => Promise<readonly LibraryItem[] | null>;
  change: (change: LibraryChange) => Promise<boolean>;
};
