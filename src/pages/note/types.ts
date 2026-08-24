export type Note = {
  id: string;
  emoji: string;
  title: string;
  date: string;
  markdown: string;
  /** Local file URI or remote URL. Null when the note has no recording. */
  audio: string | null;
};
