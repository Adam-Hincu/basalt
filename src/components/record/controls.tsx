import { buttonBorder, color, fg, fontStyle, space } from "@/constants/tokens";
import {
  Button,
  HStack,
  Image,
  ProgressView,
  Text,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  controlSize,
  disabled,
  frame,
  opacity,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";

const glyphCrossfade = Animation.easeInOut({ duration: 0.22 });
const glyph = space.lg;

export type RecordSheetButtonProps = {
  label: string;
  pendingLabel: string;
  systemImage: string;
  pending: boolean;
  enabled: boolean;
  destructive?: boolean;
  onPress: () => void;
};

/**
 * Glass capsule used on the recording sheet. The glyph crossfades to a
 * spinner while pause, resume, or stop is in flight.
 */
export function RecordSheetButton({
  label,
  pendingLabel,
  systemImage,
  pending,
  enabled,
  destructive = false,
  onPress,
}: RecordSheetButtonProps) {
  return (
    <Button
      onPress={() => {
        if (!enabled || pending) {
          return;
        }
        onPress();
      }}
      modifiers={[
        buttonStyle("glass"),
        buttonBorder.capsule,
        controlSize("large"),
        disabled(!enabled && !pending),
        accessibilityLabel(pending ? pendingLabel : label),
      ]}
    >
      <HStack spacing={space.sm} alignment="center">
        <ZStack modifiers={[frame({ width: glyph, height: glyph })]}>
          <Image
            systemName={systemImage}
            color={destructive ? color.destructive : color.label}
            modifiers={[
              fontStyle("body"),
              opacity(pending ? 0 : 1),
              animation(glyphCrossfade, pending),
            ]}
          />
          <ProgressView
            modifiers={[
              progressViewStyle("circular"),
              controlSize("small"),
              frame({ width: glyph, height: glyph }),
              opacity(pending ? 1 : 0),
              animation(glyphCrossfade, pending),
            ]}
          />
        </ZStack>
        <Text
          modifiers={[
            fontStyle("body", { weight: "semibold" }),
            destructive ? fg.destructive : fg.primary,
          ]}
        >
          {label}
        </Text>
      </HStack>
    </Button>
  );
}
