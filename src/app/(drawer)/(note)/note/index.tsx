import { useActiveItem } from "@/library";
import { useScreenInPlace } from "@/navigation/use-screen-in-place";
import { NotePage } from "@/pages/note/note";

export default function NoteScreen() {
  const active = useActiveItem();
  const inPlace = useScreenInPlace();

  return inPlace && active?.kind === "note" ? (
    <NotePage key={active.id} item={active} />
  ) : null;
}
