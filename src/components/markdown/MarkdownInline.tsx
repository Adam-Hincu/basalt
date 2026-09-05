import type { MarkdownInline } from "@/api/markdown";
import { color, fill, fontStyle, wrapText } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Text } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  bold,
  font,
  foregroundStyle,
  italic,
  onTapGesture,
  redacted,
  strikethrough,
  underline,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { MarkdownImage } from "./blocks/MarkdownImage";
import { useMarkdownRender } from "./context";
import * as Linking from "expo-linking";

type MarkdownInlinesProps = {
  nodes: readonly MarkdownInline[];
  modifiers?: Parameters<typeof Text>[0]["modifiers"];
};

export function MarkdownInlines({ nodes, modifiers }: MarkdownInlinesProps) {
  if (nodes.length === 0) return null;
  if (nodes.length === 1 && nodes[0].type === "Image" && !nodes[0].isInline) {
    return <MarkdownImage node={nodes[0]} />;
  }

  return (
    <Text modifiers={[...wrapText, ...(modifiers ?? [])]}>
      {nodes.map((node, index) => (
        <MarkdownInline
          key={`${node.type}-${node.range.start}-${index}`}
          node={node}
        />
      ))}
    </Text>
  );
}

type MarkdownInlineProps = {
  node: MarkdownInline;
};

export function MarkdownInline({ node }: MarkdownInlineProps) {
  switch (node.type) {
    case "Text":
      return <Text>{node.content}</Text>;
    case "SoftBreak":
      return <Text> </Text>;
    case "LineBreak":
      return <Text>{"\n"}</Text>;
    case "Strong":
      return (
        <Text modifiers={[bold()]}>
          <Nested nodes={node.children} />
        </Text>
      );
    case "Emphasis":
      return (
        <Text modifiers={[italic()]}>
          <Nested nodes={node.children} />
        </Text>
      );
    case "Strikethrough":
      return (
        <Text modifiers={[strikethrough({ isActive: true, pattern: "solid" })]}>
          <Nested nodes={node.children} />
        </Text>
      );
    case "Underline":
      return (
        <Text modifiers={[underline({ isActive: true, pattern: "solid" })]}>
          <Nested nodes={node.children} />
        </Text>
      );
    case "Code":
      return (
        <Text
          modifiers={[
            fontStyle("callout", { design: "monospaced" }),
            fill(color.tertiaryFill, "control"),
          ]}
        >
          {node.content}
        </Text>
      );
    case "Link":
      return <MarkdownLink node={node} />;
    case "Image":
      return <MarkdownImage node={node} inline />;
    case "Spoiler":
      return <MarkdownSpoiler node={node} />;
    case "Highlight":
      return (
        <Text modifiers={[fill(color.warning, "control")]}>
          <Nested nodes={node.children} />
        </Text>
      );
    case "Superscript":
    case "Subscript":
      return (
        <Text modifiers={[fontStyle("caption2")]}>
          <Nested nodes={node.children} />
        </Text>
      );
    case "LatexMathInline":
    case "LatexMathDisplay":
      return (
        <Text modifiers={[font({ design: "monospaced" })]}>{node.content}</Text>
      );
    default:
      return null;
  }
}

function Nested({ nodes }: { nodes: readonly MarkdownInline[] }) {
  return nodes.map((node, index) => (
    <MarkdownInline
      key={`${node.type}-${node.range.start}-${index}`}
      node={node}
    />
  ));
}

function MarkdownLink({
  node,
}: {
  node: Extract<MarkdownInline, { type: "Link" }>;
}) {
  const { onLinkPress } = useMarkdownRender();

  return (
    <Text
      modifiers={[
        foregroundStyle({ type: "color", color: color.link }),
        underline({ isActive: true, pattern: "solid" }),
        onTapGesture(() => {
          if (onLinkPress) onLinkPress(node.url);
          else void Linking.openURL(node.url);
        }),
      ]}
    >
      <Nested nodes={node.children} />
    </Text>
  );
}

function MarkdownSpoiler({
  node,
}: {
  node: Extract<MarkdownInline, { type: "Spoiler" }>;
}) {
  const { t } = useTranslation();
  const [revealed, setRevealed] = useState(false);

  return (
    <Text
      modifiers={[
        accessibilityLabel(
          revealed ? t("markdown.spoilerHide") : t("markdown.spoilerShow"),
        ),
        ...(revealed ? [] : [redacted("placeholder")]),
        onTapGesture(() => setRevealed((open) => !open)),
      ]}
    >
      <Nested nodes={node.children} />
    </Text>
  );
}
