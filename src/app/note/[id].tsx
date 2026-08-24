import { Note, NoteNotFound } from "@/pages/note/note";
import { loadNote } from "@/pages/note/notes";
import { useLocalSearchParams } from "expo-router";

export default function NoteScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;
  const note = loadNote(id);

  if (!note) {
    return <NoteNotFound />;
  }

  return <Note note={note} />;
}
