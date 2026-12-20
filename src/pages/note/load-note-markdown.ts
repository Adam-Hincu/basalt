import { notes, parseResult } from "@/api/notes";

/** The note's generated markdown without its title section (shown as the page title). */
export async function loadNoteMarkdown(id: string): Promise<string> {
  const source = notes.readMarkdown(id);
  if (!source) return "";
  return parseResult(source).body.trim();
}
