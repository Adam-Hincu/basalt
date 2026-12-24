import {
  brandTint,
  buttonBorder,
  capsule,
  color,
  dimmed,
  fg,
  fontStyle,
  messageSheet,
  prominentButton,
  wrapText,
} from "@/constants/tokens";
import { Button, HStack, Image, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityHidden,
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  controlSize,
  disabled,
  foregroundStyle,
  frame,
  multilineTextAlignment,
  opacity,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps, ReactNode } from "react";

import { Spinner } from "./spinner";

type SystemImage = ComponentProps<typeof Image>["systemName"];
type FillColor = (typeof color)["label"];

/** Icon, title, and description: what a small sheet is about. */
export function SheetMessage({
  icon,
  tinted = false,
  title,
  description,
}: {
  icon?: SystemImage;
  /** For something new, rather than for a problem. */
  tinted?: boolean;
  title: string;
  description?: string;
}) {
  return (
    <VStack
      spacing={messageSheet.iconGap}
      modifiers={[accessibilityElement("combine")]}
    >
      {icon ? (
        <Image
          systemName={icon}
          size={messageSheet.icon}
          color={tinted ? color.tint : color.secondaryLabel}
          modifiers={[accessibilityHidden(true)]}
        />
      ) : null}
      <VStack spacing={messageSheet.textGap}>
        <Text
          modifiers={[
            fontStyle("title2", { weight: "semibold" }),
            fg.primary,
            multilineTextAlignment("center"),
          ]}
        >
          {title}
        </Text>
        {description ? (
          <Text
            modifiers={[
              fontStyle("subheadline"),
              fg.secondary,
              multilineTextAlignment("center"),
              ...wrapText.slice(1),
            ]}
          >
            {description}
          </Text>
        ) : null}
      </VStack>
    </VStack>
  );
}

/** Full-width capsule in a color of its own. */
export function WideButton({
  label,
  logo,
  fill,
  labelColor,
  busy = false,
  isDisabled = false,
  onPress,
}: {
  label: string;
  logo?: ReactNode;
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
          background(fill, capsule),
          contentShape(capsule),
          opacity(isDisabled ? dimmed : 1),
        ]}
      >
        {busy ? (
          <Spinner label={label} />
        ) : (
          <>
            {logo}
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

/** The one main button, filled with the tint. */
export function ProminentButton({
  label,
  onPress,
}: {
  label: string;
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
      <Text
        modifiers={[
          fontStyle("body", { weight: "medium" }),
          frame({ maxWidth: Infinity }),
        ]}
      >
        {label}
      </Text>
    </Button>
  );
}

/** The way out of the sheet. */
export function QuietButton({
  label,
  onPress,
}: {
  label: string;
  onPress: () => void;
}) {
  return (
    <Button onPress={onPress} modifiers={[buttonStyle("plain")]}>
      <Text
        modifiers={[
          fontStyle("body"),
          fg.primary,
          frame({ maxWidth: Infinity, minHeight: messageSheet.button }),
          contentShape(capsule),
        ]}
      >
        {label}
      </Text>
    </Button>
  );
}
