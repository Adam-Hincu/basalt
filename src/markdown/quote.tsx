import { fg, pad, space } from "@/constants/tokens";
import { HStack, Rectangle, VStack } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdQuote({ children }: { children: ReactNode }) {
  return (
    <HStack
      alignment="top"
      spacing={space.md}
      modifiers={[frame({ maxWidth: Infinity, alignment: "leading" })]}
    >
      <Rectangle
        modifiers={[
          frame({ width: space.xs, maxHeight: Infinity }),
          fg.tint,
        ]}
      />
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[
          pad.y("sm"),
          frame({ maxWidth: Infinity, alignment: "leading" }),
        ]}
      >
        {children}
      </VStack>
    </HStack>
  );
}
