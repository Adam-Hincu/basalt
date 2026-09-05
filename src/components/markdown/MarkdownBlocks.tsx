import type { MarkdownBlock } from "@/api/markdown";
import { flexLeading, pad } from "@/constants/tokens";
import { Spacer, VStack } from "@expo/ui/swift-ui";
import { MarkdownBulletList } from "./blocks/MarkdownBulletList";
import { MarkdownCodeBlock } from "./blocks/MarkdownCodeBlock";
import { MarkdownDivider } from "./blocks/MarkdownDivider";
import { MarkdownHeading } from "./blocks/MarkdownHeading";
import { MarkdownMath } from "./blocks/MarkdownMath";
import { MarkdownNumberedList } from "./blocks/MarkdownNumberedList";
import { MarkdownParagraph } from "./blocks/MarkdownParagraph";
import { MarkdownQuote } from "./blocks/MarkdownQuote";
import { MarkdownTable } from "./blocks/MarkdownTable";
import { MarkdownTaskList } from "./blocks/MarkdownTaskList";
import { NestedBlocksProvider } from "./nested-blocks";

type MarkdownBlocksProps = {
  blocks: readonly MarkdownBlock[];
};

export function MarkdownBlocks({ blocks }: MarkdownBlocksProps) {
  return (
    <NestedBlocksProvider render={MarkdownBlocks}>
      {blocks.map((block, index) => (
        <MarkdownBlockView
          key={`${block.type}-${block.range.start}-${index}`}
          block={block}
        />
      ))}
    </NestedBlocksProvider>
  );
}

export function MarkdownBlockView({ block }: { block: MarkdownBlock }) {
  switch (block.type) {
    case "Heading":
      return <MarkdownHeading node={block} />;
    case "Paragraph":
      return <MarkdownParagraph node={block} />;
    case "Blockquote":
      return <MarkdownQuote node={block} />;
    case "UnorderedList":
      return block.children.length > 0 &&
        block.children.every((item) => item.task) ? (
        <MarkdownTaskList node={block} />
      ) : (
        <MarkdownBulletList node={block} />
      );
    case "OrderedList":
      return block.children.length > 0 &&
        block.children.every((item) => item.task) ? (
        <MarkdownTaskList node={block} />
      ) : (
        <MarkdownNumberedList node={block} />
      );
    case "Table":
      return <MarkdownTable node={block} />;
    case "CodeBlock":
      return <MarkdownCodeBlock node={block} />;
    case "ThematicBreak":
      return <MarkdownDivider node={block} />;
    case "LatexMathDisplay":
      return <MarkdownMath node={block} />;
    case "Blank":
      return (
        <VStack
          modifiers={[
            flexLeading,
            pad.y(block.lineCount > 1 ? "sm" : "xs"),
          ]}
        >
          <Spacer />
        </VStack>
      );
    default:
      return null;
  }
}
