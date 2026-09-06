import {
    expoTextMarkdownSupported,
    toExpoTextMarkdown,
    type MarkdownInline as InlineNode,
} from "@/api/markdown";
import {
    color,
    fg,
    fill,
    flexLeading,
    fontStyle,
    space,
    wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Text, VStack } from "@expo/ui/swift-ui";
import {
    accessibilityLabel,
    foregroundStyle,
    onTapGesture,
    redacted,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { MarkdownFallbackInline } from "./blocks/fallback";
import { MarkdownImage } from "./blocks/image";

type TextModifiers = Parameters<typeof Text>[0]["modifiers"];

type MarkdownInlinesProps = {
  nodes: readonly InlineNode[];
  modifiers?: TextModifiers;
  /** When false, size to content so table cells can measure column width. */
  wrap?: boolean;
};

/**
 * Expo UI `Text` concatenates only string children or direct `Text` nodes.
 * Wrapper components (including this file's `MarkdownInline`) are dropped, which
 * leaves list markers visible and the copy invisible. Supported inlines go
 * through one `markdownEnabled` string so the paragraph can wrap; everything
 * else is a sibling view.
 */
export function MarkdownInlines({
  nodes,
  modifiers,
  wrap = true,
}: MarkdownInlinesProps) {
  const inlines = flattenUnsupportedInlines(nodes);
  if (inlines.length === 0) return null;
  if (inlines.length === 1 && inlines[0].type === "Image" && !inlines[0].isInline) {
    return <MarkdownImage node={inlines[0]} />;
  }

  const runs = splitInlineRuns(inlines);
  if (runs.length === 1) {
    return <InlineRunView run={runs[0]} modifiers={modifiers} wrap={wrap} />;
  }

  return (
    <VStack
      alignment="leading"
      spacing={space.xs}
      modifiers={wrap ? [flexLeading] : []}
    >
      {runs.map((run, index) => (
        <InlineRunView
          key={`${run.kind}-${index}`}
          run={run}
          modifiers={modifiers}
          wrap={wrap}
        />
      ))}
    </VStack>
  );
}

type InlineRun =
  | { kind: "text"; nodes: InlineNode[] }
  | { kind: "custom"; node: InlineNode };

/** Expo Text has no underline marker — keep the copy in the paragraph. */
function flattenUnsupportedInlines(nodes: readonly InlineNode[]): InlineNode[] {
  const out: InlineNode[] = [];
  for (const node of nodes) {
    if (node.type === "Underline") {
      out.push(...flattenUnsupportedInlines(node.children));
      continue;
    }
    if (
      "children" in node &&
      Array.isArray(node.children) &&
      node.type !== "Image"
    ) {
      out.push({
        ...node,
        children: flattenUnsupportedInlines(node.children),
      });
      continue;
    }
    out.push(node);
  }
  return out;
}

function splitInlineRuns(nodes: readonly InlineNode[]): InlineRun[] {
  const runs: InlineRun[] = [];
  for (const node of nodes) {
    if (expoTextMarkdownSupported(node)) {
      const last = runs[runs.length - 1];
      if (last?.kind === "text") last.nodes.push(node);
      else runs.push({ kind: "text", nodes: [node] });
    } else {
      runs.push({ kind: "custom", node });
    }
  }
  return runs;
}

function InlineRunView({
  run,
  modifiers,
  wrap,
}: {
  run: InlineRun;
  modifiers?: TextModifiers;
  wrap: boolean;
}) {
  if (run.kind === "text") {
    return (
      <ExpoMarkdownText nodes={run.nodes} modifiers={modifiers} wrap={wrap} />
    );
  }
  return <MarkdownInline node={run.node} modifiers={modifiers} wrap={wrap} />;
}

function ExpoMarkdownText({
  nodes,
  modifiers,
  wrap = true,
}: {
  nodes: readonly InlineNode[];
  modifiers?: TextModifiers;
  wrap?: boolean;
}) {
  const source = toExpoTextMarkdown(nodes);
  if (source.length === 0) return null;
  return (
    <Text
      markdownEnabled
      modifiers={[
        ...(wrap ? wrapText : []),
        ...(modifiers ?? [fg.primary]),
      ]}
    >
      {source}
    </Text>
  );
}

type MarkdownInlineProps = {
  node: InlineNode;
  modifiers?: TextModifiers;
  wrap?: boolean;
};

export function MarkdownInline({
  node,
  modifiers,
  wrap = true,
}: MarkdownInlineProps) {
  if (expoTextMarkdownSupported(node)) {
    return (
      <ExpoMarkdownText nodes={[node]} modifiers={modifiers} wrap={wrap} />
    );
  }

  const extras: TextModifiers = [
    ...(wrap ? wrapText : []),
    ...(modifiers ?? [fg.primary]),
  ];

  switch (node.type) {
    case "Image":
      return <MarkdownImage node={node} />;
    case "Spoiler":
      return <MarkdownSpoiler node={node} modifiers={extras} />;
    case "Highlight":
      return (
        <Text
          markdownEnabled
          modifiers={[fill(color.warning, "control"), ...extras]}
        >
          {toExpoTextMarkdown(node.children)}
        </Text>
      );
    case "FootnoteReference":
      return <MarkdownFootnoteRef node={node} />;
    case "Fallback":
      return <MarkdownFallbackInline node={node} />;
    default:
      return null;
  }
}

function MarkdownFootnoteRef({
  node,
}: {
  node: Extract<InlineNode, { type: "FootnoteReference" }>;
}) {
  const { t } = useTranslation();
  return (
    <Text
      modifiers={[
        fontStyle("caption2"),
        foregroundStyle({ type: "color", color: color.link }),
        accessibilityLabel(t("markdown.footnote", { n: node.index })),
      ]}
    >
      {`${node.index}`}
    </Text>
  );
}

function MarkdownSpoiler({
  node,
  modifiers,
}: {
  node: Extract<InlineNode, { type: "Spoiler" }>;
  modifiers?: TextModifiers;
}) {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);

  return (
    <Text
      markdownEnabled
      modifiers={[
        accessibilityLabel(
          revealed ? t("markdown.spoilerHide") : t("markdown.spoilerShow"),
        ),
        ...(revealed ? [] : [redacted("placeholder")]),
        onTapGesture(() => setRevealed((open) => !open)),
        ...(modifiers ?? []),
      ]}
    >
      {toExpoTextMarkdown(node.children)}
    </Text>
  );
}
