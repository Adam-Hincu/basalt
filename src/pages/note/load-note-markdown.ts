const MARKDOWN_PREVIEW_ID = "6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441";

/** Placeholder content. Loaded on demand, like the real thing will be. */
export async function loadNoteMarkdown(id: string): Promise<string> {
  if (id === MARKDOWN_PREVIEW_ID) {
    const meta = await import(
      "@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/meta.json"
    );
    return meta.default.placeholderMetroJsonLoader.trim();
  }

  const content = await import("@/pages/shared/placeholder-data/content.json");
  const notes: Record<string, string> = content.default;
  return notes[id] ?? "";
}
