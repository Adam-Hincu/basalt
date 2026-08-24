export type Note = {
  id: string;
  emoji: string;
  title: string | null;
  date: string;
  markdown: string | null;
  "recording-file-name": string;
  /** Local file URI or remote URL. Null when the note has no recording. */
  audio: string | null;
};

/** Prefer generated title; fall back to the recording file name. */
export function noteTitle(note: Note): string {
  const title = note.title?.trim();
  return title || note["recording-file-name"];
}
