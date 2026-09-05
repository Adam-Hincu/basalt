import type { BlockquoteNode } from "@/api/markdown";
import {
  color,
  flexLeading,
  pad,
  space,
  squircle,
} from "@/constants/tokens";
import { HStack, Spacer, VStack } from "@expo/ui/swift-ui";
import { background, frame } from "@expo/ui/swift-ui/modifiers";
import { NestedMarkdownBlocks } from "../nested-blocks";

type MarkdownQuoteProps = {
  node: BlockquoteNode;
};

export function MarkdownQuote({ node }: MarkdownQuoteProps) {
  return (
    <HStack
      alignment="top"
      spacing={space.sm}
      modifiers={[flexLeading]}
    >
      <VStack
        modifiers={[
          frame({ width: space.xs, maxHeight: Infinity }),
          background(color.tertiaryLabel, squircle("control")),
        ]}
      >
        <Spacer />
      </VStack>
      <VStack
        alignment="leading"
        spacing={space.sm}
        modifiers={[flexLeading, pad.y("xs")]}
      >
        <NestedMarkdownBlocks blocks={node.children} />
      </VStack>
    </HStack>
  );
}
