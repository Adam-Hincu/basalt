import { NotePage } from "@/pages/note/note";
import { useLocalSearchParams } from "expo-router";

export default function NoteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <NotePage id={Array.isArray(id) ? id[0] : id} />;
}
