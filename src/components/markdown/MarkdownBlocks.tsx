import type { ListItemNode, MarkdownBlock } from "@/api/markdown";
import { color, fg, flexLeading, fontStyle, pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Group, HStack, ProgressView, Spacer } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  progressViewStyle,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import {
  startTransition,
  useEffect,
  useState,
  type ComponentProps,
} from "react";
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

const INITIAL_VISIBLE_BLOCKS = 6;
const VISIBLE_BLOCK_PAGE = 6;

type GroupModifiers = NonNullable<ComponentProps<typeof Group>["modifiers"]>;

/** Wrap a top-level block in a view — never a `Text`. Nested blocks stay unwrapped. */
export type MarkdownBlockChrome = (index: number) => GroupModifiers;

type MarkdownBlocksProps = {
  blocks: readonly MarkdownBlock[];
  /**
   * Reveal top-level blocks in pages after each commit.
   * Nested lists/quotes stay eager.
   */
  windowed?: boolean;
  /**
   * Applied only to this list's blocks. Nested `MarkdownBlocks` (quotes, list
   * bodies) do not inherit it, so inlines stay a single `markdownEnabled` Text.
   */
  blockChrome?: MarkdownBlockChrome;
};

export function MarkdownBlocks({
  blocks,
  windowed = false,
  blockChrome,
}: MarkdownBlocksProps) {
  const { t } = useTranslation();
  const [visibleCount, setVisibleCount] = useState(() =>
    windowed ? Math.min(INITIAL_VISIBLE_BLOCKS, blocks.length) : blocks.length,
  );

  useEffect(() => {
    if (!windowed || visibleCount >= blocks.length) return;

    startTransition(() => {
      setVisibleCount((count) =>
        Math.min(count + VISIBLE_BLOCK_PAGE, blocks.length),
      );
    });
  }, [blocks.length, visibleCount, windowed]);

  const visible = windowed ? blocks.slice(0, visibleCount) : blocks;
  const hasMore = windowed && visibleCount < blocks.length;

  return (
    <>
      {visible.map((block, index) => {
        const key = `${block.type}-${block.range.start}-${index}`;
        if (!blockChrome) {
          return <MarkdownBlockView key={key} block={block} />;
        }

        return (
          <Group key={key} modifiers={blockChrome(index)}>
            <MarkdownBlockView block={block} />
          </Group>
        );
      })}
      {hasMore ? (
        <HStack
          modifiers={[
            flexLeading,
            frame({ minWidth: 0, maxWidth: Infinity }),
            pad.y("lg"),
            accessibilityLabel(t("markdown.loading")),
          ]}
        >
          <Spacer />
          <ProgressView
            modifiers={[
              progressViewStyle("circular"),
              tint(color.secondaryLabel),
            ]}
          />
          <Spacer />
        </HStack>
      ) : null}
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
