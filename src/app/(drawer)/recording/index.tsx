import { useActiveItem } from "@/library";
import { useScreenInPlace } from "@/navigation/use-screen-in-place";
import { RecordingPage } from "@/pages/recording/recording";

export default function RecordingScreen() {
  const active = useActiveItem();
  const inPlace = useScreenInPlace();

  return inPlace && active?.kind === "recording" ? (
    <RecordingPage key={active.id} item={active} />
  ) : null;
}
