import type { ListItemNode, MarkdownBlock } from "@/api/markdown";
import { fg, fontStyle } from "@/constants/tokens";
import {
  MarkdownBulletList,
  MarkdownCodeBlock,
  MarkdownDivider,
  MarkdownHeading,
  MarkdownNumberedList,
  MarkdownParagraph,
  MarkdownQuote,
  MarkdownTable,
  MarkdownTaskList,
} from "./blocks";
import { MarkdownInlines } from "./MarkdownInline";

type MarkdownBlocksProps = {
  blocks: readonly MarkdownBlock[];
};

export function MarkdownBlocks({ blocks }: MarkdownBlocksProps) {
  return (
    <>
      {blocks.map((block, index) => (
        <MarkdownBlockView
          key={`${block.type}-${block.range.start}-${index}`}
          block={block}
        />
      ))}
    </>
  );
}

export function MarkdownBlockView({ block }: { block: MarkdownBlock }) {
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
      return block.children.length > 0 &&
        block.children.every((item) => item.task) ? (
        <MarkdownTaskList node={block} itemBody={listItemBody} />
      ) : (
        <MarkdownBulletList node={block} itemBody={listItemBody} />
      );
    case "OrderedList":
      return block.children.length > 0 &&
        block.children.every((item) => item.task) ? (
        <MarkdownTaskList node={block} itemBody={listItemBody} />
      ) : (
        <MarkdownNumberedList node={block} itemBody={listItemBody} />
      );
    case "Table":
      return <MarkdownTable node={block} />;
    case "CodeBlock":
      return <MarkdownCodeBlock node={block} />;
    case "ThematicBreak":
      return <MarkdownDivider node={block} />;
    default:
      return null;
  }
}

function listItemBody(item: ListItemNode) {
  const blocks = item.children;
  const textModifiers = [fontStyle("body"), fg.primary];
  if (blocks.length === 1 && blocks[0].type === "Paragraph") {
    return (
      <MarkdownInlines nodes={blocks[0].children} modifiers={textModifiers} />
    );
  }
  return <MarkdownBlocks blocks={blocks} />;
}
