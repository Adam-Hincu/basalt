import { capsule, color, fg, fontStyle, pillButton } from "@/constants/tokens";
import { Button, Text } from "@expo/ui/swift-ui";
import {
  background,
  buttonStyle,
  contentShape,
  fixedSize,
  frame,
  lineLimit,
  padding,
} from "@expo/ui/swift-ui/modifiers";

type PillButtonProps = {
  label: string;
  onPress: () => void;
};

/** Small capsule, for the one thing to do in a card or an empty state. */
export function PillButton({ label, onPress }: PillButtonProps) {
  return (
    <Button onPress={onPress} modifiers={[buttonStyle("plain")]}>
      <Text
        modifiers={[
          fontStyle("body", { weight: "medium" }),
          fg.tint,
          lineLimit(1),
          fixedSize(),
          padding({ horizontal: pillButton.padding }),
          frame({ minHeight: pillButton.height }),
          background(color.tertiaryFill, capsule),
          contentShape(capsule),
        ]}
      >
        {label}
      </Text>
    </Button>
  );
}
