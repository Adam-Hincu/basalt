import { useTranslation } from "@/i18n";
import { Note, NoteNotFound } from "@/pages/note/note";
import { resolveNote } from "@/pages/note/notes";
import { useLocalSearchParams } from "expo-router";

export default function NoteScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const { t } = useTranslation();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const note = resolveNote(id, t);

  if (!note) {
    return <NoteNotFound />;
  }

  return <Note note={note} />;
}
