import { clipCapsule, fg, flexLeading, pad, space } from "@/constants/tokens";
import { HStack, Rectangle, VStack } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  layoutPriority,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdQuote({ children }: { children: ReactNode }) {
  return (
    <HStack
      alignment="top"
      spacing={space.md}
      modifiers={[
        flexLeading,
        fixedSize({ horizontal: false, vertical: true }),
      ]}
    >
      <Rectangle
        modifiers={[
          frame({ width: space.xs }),
          fg.tint,
          clipCapsule(),
        ]}
      />
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[
          pad.y("sm"),
          flexLeading,
          layoutPriority(1),
          fixedSize({ horizontal: false, vertical: true }),
        ]}
      >
        {children}
      </VStack>
    </HStack>
  );
}
