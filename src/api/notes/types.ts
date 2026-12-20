export type NoteKind = "draft" | "note";

/** Where a draft is in the Generate Notes pipeline. `undefined` means idle. */
export type NoteGeneration =
  | { state: "running"; startedAt: string }
  | { state: "failed"; code: string; message: string; failedAt: string };

export type Note = {
  id: string;
  kind: NoteKind;
  title: string;
  /** Short preview: the generated summary, or empty for drafts. */
  description: string;
  createdAt: string;
  updatedAt: string;
  durationMs: number;
  /** File name inside the note folder, e.g. `audio.m4a`. */
  audioFile: string;
  mimeType: string;
  byteSize: number;
  pinned: boolean;
  /** Set while the note is in the trash. */
  trashedAt?: string;
  generation?: NoteGeneration;
  /** Model that produced the markdown, for About/debug. */
  model?: string;
};

export type NewDraft = {
  /** Recorded or imported audio file. It is moved into the note folder. */
  sourceUri: string;
  durationMs: number;
  mimeType: string;
  fileName: string;
  title?: string;
  createdAt?: Date;
};

/** File access the store needs. Swapped for an in-memory fake in tests. */
export type NotesStorage = {
  listIds(): string[];
  readMeta(id: string): unknown;
  writeMeta(note: Note): void;
  readMarkdown(id: string): string | null;
  writeMarkdown(id: string, markdown: string): void;
  /** Moves the audio into the note folder and returns its final byte size. */
  adoptAudio(id: string, sourceUri: string, fileName: string): number;
  audioUri(id: string, fileName: string): string;
  remove(id: string): void;
};
