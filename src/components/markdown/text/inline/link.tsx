import { fg, fontStyle } from "@/constants/tokens";
import { Link } from "@expo/ui/swift-ui";

export function MdLink({
  destination,
  label,
}: {
  destination: string;
  label: string;
}) {
  return (
    <Link
      label={label}
      destination={destination}
      modifiers={[fontStyle("body"), fg.tint]}
    />
  );
}
