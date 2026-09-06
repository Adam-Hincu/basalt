import { flexLeading, markdownList } from "@/constants/tokens";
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
    <HStack
      alignment={alignment}
      spacing={markdownList.markerSpacing}
      modifiers={[flexLeading]}
    >
      {marker}
      <VStack
        alignment="leading"
        spacing={markdownList.blockSpacing}
        modifiers={[flexLeading]}
      >
        {children}
      </VStack>
    </HStack>
  );
}
