import { capsule, color, fg, fontStyle, pad, space } from "@/constants/tokens";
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
  buttonStyle,
  contentShape,
  disabled,
  frame,
  glassEffect,
  opacity,
  progressViewStyle,
  tint,
} from "@expo/ui/swift-ui/modifiers";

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
 * Glass capsule used on the recording sheet. Spinner matches the note generate button.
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
        buttonStyle("plain"),
        contentShape(capsule),
        disabled(!enabled && !pending),
        accessibilityLabel(pending ? pendingLabel : label),
      ]}
    >
      <HStack
        spacing={space.sm}
        alignment="center"
        modifiers={[
          pad.x("lg"),
          pad.y("md"),
          glassEffect({
            glass: {
              variant: "regular",
              interactive: enabled && !pending,
            },
            shape: "capsule",
          }),
        ]}
      >
        <ZStack modifiers={[frame({ width: space.lg, height: space.lg })]}>
          <Image
            systemName={systemImage}
            color={destructive ? color.destructive : color.label}
            modifiers={[fontStyle("body"), opacity(pending ? 0 : 1)]}
          />
          <ProgressView
            modifiers={[
              progressViewStyle("circular"),
              frame({ width: space.lg, height: space.lg }),
              ...(destructive ? [tint(color.destructive)] : []),
              opacity(pending ? 1 : 0),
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
