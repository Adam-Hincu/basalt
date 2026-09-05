import type { AudioSource } from "expo-audio";

export type LibraryShelf = "notes" | "drafts" | "trash";

export type LibraryOrigin = "notes" | "drafts";

/** Fast list projection. Home, drafts, and trash read only this file. */
export type LibraryIndexItem = {
  id: string;
  title: string;
  preview: string;
  updatedAt: string;
  pinned?: boolean;
};

export type LibraryIndex = {
  v: 1;
  items: readonly LibraryIndexItem[];
};

/** Per-record sidecar. Audio bytes and markdown live in sibling files. */
export type RecordMeta = {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  audio: string;
  pinned?: boolean;
  trashedAt?: string;
};

export type LibraryItem = {
  id: string;
  shelf: LibraryOrigin;
  title: string;
  createdAt: string;
  updatedAt: string;
  pinned: boolean;
  /** `null` when the recording has not been analyzed. */
  markdown: string | null;
  audio: AudioSource;
};
