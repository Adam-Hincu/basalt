import type { ListItemNode, MarkdownBlock } from "@/api/markdown";
import { memo } from "react";

import {
  MarkdownCodeBlock,
  MarkdownDivider,
  MarkdownHeading,
  MarkdownList,
  MarkdownParagraph,
  MarkdownQuote,
  MarkdownTable,
} from "./blocks";
import { MarkdownInlines } from "./MarkdownInline";

type MarkdownBlocksProps = {
  blocks: readonly MarkdownBlock[];
};

/** Memoized: blocks already on screen do not render again when more arrive. */
export const MarkdownBlocks = memo(function MarkdownBlocks({
  blocks,
}: MarkdownBlocksProps) {
  return blocks.map((block, index) => (
    <MarkdownBlockView key={`${block.type}-${index}`} block={block} />
  ));
});

function MarkdownBlockView({ block }: { block: MarkdownBlock }) {
  switch (block.type) {
    case "Heading":
      return <MarkdownHeading node={block} />;
    case "Paragraph":
      return <MarkdownParagraph node={block} />;
    case "Blockquote":
      return (
        <MarkdownQuote>
          <MarkdownBlocks blocks={block.children} />
        </MarkdownQuote>
      );
    case "UnorderedList":
    case "OrderedList":
      return <MarkdownList node={block} itemBody={listItemBody} />;
    case "Table":
      return <MarkdownTable node={block} />;
    case "CodeBlock":
      return <MarkdownCodeBlock node={block} />;
    case "ThematicBreak":
      return <MarkdownDivider />;
    default:
      return null;
  }
}

function listItemBody(item: ListItemNode) {
  const [first, ...rest] = item.children;
  if (first?.type === "Paragraph" && rest.length === 0) {
    return <MarkdownInlines nodes={first.children} />;
  }
  return <MarkdownBlocks blocks={item.children} />;
}
