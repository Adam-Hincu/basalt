import { flexLeading, pad, space, type Space } from "@/constants/tokens";
import { HStack, VStack } from "@expo/ui/swift-ui";
import { fixedSize, layoutPriority } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdRail({
  alignment = "firstTextBaseline",
  gap = "sm",
  bodyPadY,
  rail,
  children,
}: {
  alignment?: "firstTextBaseline" | "top";
  gap?: Space;
  bodyPadY?: Space;
  rail: ReactNode;
  children: ReactNode;
}) {
  return (
    <HStack
      alignment={alignment}
      spacing={space[gap]}
      modifiers={[
        flexLeading,
        fixedSize({ horizontal: false, vertical: true }),
      ]}
    >
      {rail}
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[
          ...(bodyPadY ? [pad.y(bodyPadY)] : []),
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
