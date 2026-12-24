import {
  capsule,
  color,
  fg,
  fontStyle,
  messageSheet,
  wrapText,
} from "@/constants/tokens";
import { Button, Image, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityHidden,
  buttonStyle,
  contentShape,
  frame,
  multilineTextAlignment,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

type SystemImage = ComponentProps<typeof Image>["systemName"];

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
