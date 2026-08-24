import { Note, NoteNotFound } from "@/pages/note/note";
import { loadNote } from "@/pages/note/notes";
import { subscribeNoteCatalog } from "@/api/audio/note-catalog-events";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";

export default function NoteScreen() {
  const { id: rawId } = useLocalSearchParams<{ id: string }>();
  const id = Array.isArray(rawId) ? rawId[0] : rawId;

  const [note, setNote] = useState(() => (id ? loadNote(id) : undefined));

  const reload = useCallback(() => {
    if (!id) {
      setNote(undefined);
      return;
    }
    setNote(loadNote(id));
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      reload();
    }, [reload]),
  );

  useFocusEffect(
    useCallback(() => {
      return subscribeNoteCatalog(reload);
    }, [reload]),
  );

  if (!note) {
    return <NoteNotFound />;
  }

  return <Note note={note} />;
}
