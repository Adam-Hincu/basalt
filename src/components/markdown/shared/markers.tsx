import { fg } from "@/constants/tokens";
import { Image, Text } from "@expo/ui/swift-ui";
import { fixedSize, monospacedDigit, offset } from "@expo/ui/swift-ui/modifiers";
import { Color } from "expo-router";
import { mdListRailFont } from "./list-rail";

/** Fixed bullet — sized/centered for body copy; not token-driven. */
const BULLET_SIZE = 8;
const BULLET_Y = 6;

export function MdBulletMarker() {
  return (
    <Image
      systemName="circle.fill"
      size={BULLET_SIZE}
      color={Color.ios.secondaryLabel}
      modifiers={[fixedSize(), offset({ y: BULLET_Y })]}
    />
  );
}

export function MdNumberMarker({ index }: { index: number }) {
  return (
    <Text modifiers={[mdListRailFont, fg.secondary, monospacedDigit()]}>
      {`${index}.`}
    </Text>
  );
}
