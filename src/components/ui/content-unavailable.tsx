import { color, fg, fontStyle, pad, space } from "@/constants/tokens";
import { Image, Text, VStack } from "@expo/ui/swift-ui";
import { frame, multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

type SystemImage = NonNullable<ComponentProps<typeof Image>["systemName"]>;

type ContentUnavailableProps = {
  systemImage: SystemImage;
  title: string;
  description: string;
};

export function ContentUnavailable({
  systemImage,
  title,
  description,
}: ContentUnavailableProps) {
  return (
    <VStack
      spacing={space.sm}
      alignment="center"
      modifiers={[
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
        pad.x("xxxl"),
      ]}
    >
      <Image
        systemName={systemImage}
        color={color.secondaryLabel}
        modifiers={[fontStyle("largeTitle")]}
      />
      <Text
        modifiers={[
          fontStyle("title2", { weight: "semibold" }),
          fg.primary,
          multilineTextAlignment("center"),
        ]}
      >
        {title}
      </Text>
      <Text
        modifiers={[
          fontStyle("subheadline"),
          fg.secondary,
          multilineTextAlignment("center"),
        ]}
      >
        {description}
      </Text>
    </VStack>
  );
}
