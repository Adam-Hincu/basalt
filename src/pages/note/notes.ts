import type { TxKey } from "@/i18n";
import type { Note } from "./types";

export const PLACEHOLDER_NOTE_ID = "weekend-plans";

type NoteCatalogEntry = {
  id: string;
  emojiKey: TxKey;
  titleKey: TxKey;
  dateKey: TxKey;
  bodyKey: TxKey;
};

const catalog: readonly NoteCatalogEntry[] = [
  {
    id: PLACEHOLDER_NOTE_ID,
    emojiKey: "home.placeholderNote.emoji",
    titleKey: "home.placeholderNote.title",
    dateKey: "home.placeholderNote.date",
    bodyKey: "note.placeholderNote.body",
  },
];

export function resolveNotes(t: (key: TxKey) => string): Note[] {
  return catalog.map((entry) => ({
    id: entry.id,
    emoji: t(entry.emojiKey),
    title: t(entry.titleKey),
    date: t(entry.dateKey),
    body: t(entry.bodyKey),
  }));
}

export function resolveNote(
  id: string | undefined,
  t: (key: TxKey) => string,
): Note | undefined {
  if (!id) {
    return undefined;
  }

  return resolveNotes(t).find((note) => note.id === id);
}
