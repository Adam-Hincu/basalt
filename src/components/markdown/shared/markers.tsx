import { color, fg, fontStyle } from "@/constants/tokens";
import { Image, Text } from "@expo/ui/swift-ui";
import { monospacedDigit } from "@expo/ui/swift-ui/modifiers";

export function MdBulletMarker() {
  return (
    <Image
      systemName="circle.fill"
      color={color.secondaryLabel}
      modifiers={[fontStyle("caption2")]}
    />
  );
}

export function MdNumberMarker({ index }: { index: number }) {
  return (
    <Text modifiers={[fontStyle("body"), fg.secondary, monospacedDigit()]}>
      {`${index}.`}
    </Text>
  );
}
