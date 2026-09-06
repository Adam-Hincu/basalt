import { flexLeading, space } from "@/constants/tokens";
import { HStack, VStack } from "@expo/ui/swift-ui";
import type { ComponentProps, ReactNode } from "react";

type MarkdownListItemProps = {
  marker: ReactNode;
  children: ReactNode;
  alignment?: ComponentProps<typeof HStack>["alignment"];
};

export function MarkdownListItem({
  marker,
  children,
  alignment = "top",
}: MarkdownListItemProps) {
  return (
    <HStack alignment={alignment} spacing={space.sm} modifiers={[flexLeading]}>
      {marker}
      <VStack alignment="leading" spacing={space.xs} modifiers={[flexLeading]}>
        {children}
      </VStack>
    </HStack>
  );
}
