import type {
  FootnoteDefinitionNode,
  ListItemNode,
  MarkdownBlock,
} from "@/api/markdown";
import { fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { HStack, Text, VStack } from "@expo/ui/swift-ui";
import { MarkdownBulletList } from "./blocks/MarkdownBulletList";
import { MarkdownCodeBlock } from "./blocks/MarkdownCodeBlock";
import { MarkdownDivider } from "./blocks/MarkdownDivider";
import { MarkdownFallback } from "./blocks/MarkdownFallback";
import { MarkdownHeading } from "./blocks/MarkdownHeading";
import { MarkdownNumberedList } from "./blocks/MarkdownNumberedList";
import { MarkdownParagraph } from "./blocks/MarkdownParagraph";
import { MarkdownQuote } from "./blocks/MarkdownQuote";
import { MarkdownTable } from "./blocks/MarkdownTable";
import { MarkdownTaskList } from "./blocks/MarkdownTaskList";
import { MarkdownInlines } from "./MarkdownInline";

type MarkdownBlocksProps = {
  blocks: readonly MarkdownBlock[];
};

export function MarkdownBlocks({ blocks }: MarkdownBlocksProps) {
  const main: MarkdownBlock[] = [];
  const footnotes: FootnoteDefinitionNode[] = [];
  for (const block of blocks) {
    if (block.type === "FootnoteDefinition") footnotes.push(block);
    else main.push(block);
  }

  return (
    <>
      {main.map((block, index) => (
        <MarkdownBlockView
          key={`${block.type}-${block.range.start}-${index}`}
          block={block}
        />
      ))}
      <MarkdownFootnotes items={footnotes} />
    </>
  );
}

function MarkdownFootnotes({
  items,
}: {
  items: readonly FootnoteDefinitionNode[];
}) {
  const { t } = useTranslation();
  if (items.length === 0) return null;

  return (
    <VStack alignment="leading" spacing={space.sm} modifiers={[flexLeading]}>
      <Text modifiers={[fontStyle("headline"), fg.primary]}>
        {t("markdown.footnotes")}
      </Text>
      {items.map((item) => (
        <HStack
          key={`${item.identifier}-${item.index}`}
          alignment="top"
          spacing={space.sm}
          modifiers={[flexLeading]}
        >
          <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
            {`${item.index}.`}
          </Text>
          <VStack alignment="leading" spacing={space.xs} modifiers={[flexLeading]}>
            {item.children.map((block, index) => (
              <MarkdownBlockView
                key={`${block.type}-${block.range.start}-${index}`}
                block={block}
              />
            ))}
          </VStack>
        </HStack>
      ))}
    </VStack>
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
    case "Fallback":
      return <MarkdownFallback node={block} />;
    case "FootnoteDefinition":
      return null;
    default:
      return null;
  }
}

function listItemBody(item: ListItemNode) {
  const blocks = item.children;
  if (blocks.length === 1 && blocks[0].type === "Paragraph") {
    return <MarkdownInlines nodes={blocks[0].children} />;
  }
  return <MarkdownBlocks blocks={blocks} />;
}
