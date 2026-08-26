import { Button, HStack } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  contentShape,
  frame,
  shapes,
  type ModifierConfig,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

import { space } from "@/constants/tokens";

/** Rectangular hit target for list/form row content. */
export const listRowContentShape = contentShape(shapes.rectangle());

type ListRowButtonProps = {
  children: ReactNode;
  onPress?: () => void;
  spacing?: number;
  modifiers?: ModifierConfig[];
};

/** Plain Button for Form/List rows with a full-width rectangular tap target. */
export function ListRowButton({
  children,
  onPress,
  spacing: rowSpacing = space.md,
  modifiers = [],
}: ListRowButtonProps) {
  return (
    <Button
      modifiers={[buttonStyle("plain"), ...modifiers]}
      onPress={onPress}
    >
      <HStack
        spacing={rowSpacing}
        modifiers={[
          frame({ maxWidth: Infinity, alignment: "leading" }),
          listRowContentShape,
        ]}
      >
        {children}
      </HStack>
    </Button>
  );
}
