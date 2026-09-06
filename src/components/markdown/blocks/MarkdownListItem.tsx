import { flexLeading, space } from "@/constants/tokens";
import { HStack, VStack } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";

type MarkdownListItemProps = {
  marker: ReactNode;
  children: ReactNode;
};

export function MarkdownListItem({ marker, children }: MarkdownListItemProps) {
  return (
    <HStack alignment="top" spacing={space.sm} modifiers={[flexLeading]}>
      {marker}
      <VStack alignment="leading" spacing={space.xs} modifiers={[flexLeading]}>
        {children}
      </VStack>
    </HStack>
  );
}
