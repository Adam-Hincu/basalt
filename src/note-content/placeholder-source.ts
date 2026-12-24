import type { NoteSource } from "./types";

const PREVIEW_ID = "6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441";

async function load(id: string): Promise<string> {
  if (id === PREVIEW_ID) {
    const meta = await import(
      "@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/meta.json"
    );
    return meta.default.placeholderMetroJsonLoader.trim();
  }

  const { SAMPLE_NOTES } = await import(
    "@/pages/shared/placeholder-data/notes/samples"
  );
  const number = Number.parseInt(id.split("-").at(-1) ?? "", 10) || 0;
  return SAMPLE_NOTES[number % SAMPLE_NOTES.length];
}

/** One note shows everything, the others share samples. */
export const placeholderNoteSource: NoteSource = { load, save() {} };
