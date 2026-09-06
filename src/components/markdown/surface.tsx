import {
  fg,
  fontStyle,
  insetGroupedSurface,
  pad,
  selectable,
  space,
  type Space,
} from "@/constants/tokens";
import { SelectableText } from "@/components/ui/selectable-text";
import { VStack } from "@expo/ui/swift-ui";
import { accessibilityLabel, frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MarkdownSurface({
  alignment = "leading",
  inset = "lg",
  spacing = "sm",
  label,
  children,
}: {
  alignment?: "leading" | "center";
  inset?: Space | { x: Space; y: Space } | { x: Space; top: Space; bottom: Space };
  spacing?: Space;
  label?: string;
  children: ReactNode;
}) {
  const insetMods =
    typeof inset === "string"
      ? [pad.all(inset)]
      : "y" in inset
        ? [pad.x(inset.x), pad.y(inset.y)]
        : [pad.x(inset.x), pad.top(inset.top), pad.bottom(inset.bottom)];

  return (
    <VStack
      alignment={alignment}
      modifiers={[
        ...insetGroupedSurface(),
        frame({ maxWidth: Infinity, alignment }),
        ...(label ? [accessibilityLabel(label)] : []),
      ]}
    >
      <VStack
        alignment={alignment}
        spacing={space[spacing]}
        modifiers={[...insetMods, frame({ maxWidth: Infinity, alignment })]}
      >
        {children}
      </VStack>
    </VStack>
  );
}

export function MarkdownCaptioned({
  alignment = "leading",
  caption,
  label,
  children,
}: {
  alignment?: "leading" | "center";
  caption?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <VStack
      alignment={alignment}
      spacing={space.sm}
      modifiers={[
        frame({ maxWidth: Infinity, alignment }),
        ...(label ? [accessibilityLabel(label)] : []),
      ]}
    >
      {children}
      {caption ? (
        <SelectableText modifiers={[fontStyle("caption"), fg.secondary, selectable]}>
          {caption}
        </SelectableText>
      ) : null}
    </VStack>
  );
}
