const NOTE_ID = "6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441";
const DRAFT_ID = "b2e91c04-7a58-4f16-93d0-8e4a1c5b7023";

export async function loadNoteMarkdown(id: string): Promise<string> {
  if (id === NOTE_ID) {
    const meta = await import(
      "@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/meta.json"
    );
    return meta.default.placeholderMetroJsonLoader.trim();
  }

  if (id === DRAFT_ID) {
    const meta = await import(
      "@/pages/shared/placeholder-data/drafts/b2e91c04-7a58-4f16-93d0-8e4a1c5b7023/meta.json"
    );
    return meta.default.placeholderMetroJsonLoader.trim();
  }

  return "";
}
