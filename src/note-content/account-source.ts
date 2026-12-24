import { getAccess, supabase } from "@/api/supabase";
import { findItem } from "@/library";
import { noteFile } from "@/library/files";

import type { NoteSource } from "./types";

/** From this iPhone if it has it, or else from the account. */
export const accountNoteSource: NoteSource = {
  async load(id) {
    const item = findItem(id);
    if (!item) return null;
    const here = noteFile.read(item);
    if (here !== null) return here;

    const access = await getAccess();
    if (!access.ok) return null;
    const { data, error } = await supabase
      .from("notes")
      .select("content")
      .eq("id", id)
      .maybeSingle<{ content: string | null }>();
    if (error) console.error("A note could not be loaded", error);
    const content = data?.content ?? null;
    if (content !== null) {
      try {
        noteFile.write(item, content);
      } catch (cause) {
        console.error("A note could not be kept", cause);
      }
    }
    return content;
  },
  save: noteFile.write,
};
