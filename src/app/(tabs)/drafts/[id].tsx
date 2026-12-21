import { NotePage } from "@/pages/note/note";
import { useLocalSearchParams } from "expo-router";

export default function DraftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <NotePage id={id} />;
}
