import {
  brandTint,
  buttonBorder,
  fontStyle,
  prominentButton,
} from "@/constants/tokens";
import { Button, Label, Text } from "@expo/ui/swift-ui";
import { controlSize, frame } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

const content = [
  fontStyle("body", { weight: "medium" }),
  frame({ maxWidth: Infinity }),
];

/** The one main button of a sheet or page: solid glass in the brand color. */
export function ProminentButton({
  label,
  systemImage,
  onPress,
}: {
  label: string;
  systemImage?: ComponentProps<typeof Label>["systemImage"];
  onPress: () => void;
}) {
  return (
    <Button
      onPress={onPress}
      modifiers={[
        prominentButton,
        controlSize("large"),
        buttonBorder.capsule,
        brandTint,
      ]}
    >
      {systemImage ? (
        <Label title={label} systemImage={systemImage} modifiers={content} />
      ) : (
        <Text modifiers={content}>{label}</Text>
      )}
    </Button>
  );
}
