import type { ListItemNode, MarkdownBlock } from "@/api/markdown";
import { flexLeading, space } from "@/constants/tokens";
import { HStack, VStack } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";
import { MarkdownBlocks } from "../MarkdownBlocks";
import { MarkdownInlines } from "../MarkdownInline";

type MarkdownListItemProps = {
  node: ListItemNode;
  marker: ReactNode;
};

export function MarkdownListItem({ node, marker }: MarkdownListItemProps) {
  return (
    <HStack alignment="top" spacing={space.sm} modifiers={[flexLeading]}>
      {marker}
      <VStack alignment="leading" spacing={space.xs} modifiers={[flexLeading]}>
        <MarkdownListItemBody blocks={node.children} />
      </VStack>
    </HStack>
  );
}

function MarkdownListItemBody({ blocks }: { blocks: MarkdownBlock[] }) {
  if (blocks.length === 1 && blocks[0].type === "Paragraph") {
    return <MarkdownInlines nodes={blocks[0].children} />;
  }
  return <MarkdownBlocks blocks={blocks} />;
}
