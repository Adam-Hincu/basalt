import {
  capsule,
  color,
  dimmed,
  fontStyle,
  messageSheet,
  solidGlass,
} from "@/constants/tokens";
import { Button, HStack, Text } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  disabled,
  foregroundStyle,
  frame,
  opacity,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

import { Spinner } from "./spinner";

type FillColor = (typeof color)["label"];

/** Full-width capsule of solid Liquid Glass, in a color of its own. */
export function WideButton({
  label,
  icon,
  fill,
  labelColor,
  busy = false,
  isDisabled = false,
  onPress,
}: {
  label: string;
  icon?: ReactNode;
  fill: FillColor;
  labelColor: FillColor;
  /** A spinner takes the place of the label. */
  busy?: boolean;
  /** Faded, while another button is busy. */
  isDisabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Button
      onPress={onPress}
      modifiers={[
        buttonStyle("plain"),
        accessibilityLabel(label),
        disabled(busy || isDisabled),
      ]}
    >
      <HStack
        spacing={messageSheet.buttonGap}
        modifiers={[
          frame({ maxWidth: Infinity, minHeight: messageSheet.button }),
          // Glass does not fade, so a faded button is flat.
          isDisabled ? background(fill, capsule) : solidGlass("capsule", fill),
          contentShape(capsule),
          opacity(isDisabled ? dimmed : 1),
        ]}
      >
        {busy ? (
          <Spinner label={label} />
        ) : (
          <>
            {icon}
            <Text
              modifiers={[
                fontStyle("body", { weight: "medium" }),
                foregroundStyle({ type: "color", color: labelColor }),
              ]}
            >
              {label}
            </Text>
          </>
        )}
      </HStack>
    </Button>
  );
}
