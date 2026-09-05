import type { MarkdownInline } from "@/api/markdown";
import { color, fg, fill, fontStyle, wrapText } from "@/constants/tokens";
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
import * as Linking from "expo-linking";
import { useState, type ReactNode } from "react";
import { MarkdownImage } from "./blocks/MarkdownImage";
import { useMarkdownRender } from "./context";

type MarkdownInlinesProps = {
  nodes: readonly MarkdownInline[];
  modifiers?: Parameters<typeof Text>[0]["modifiers"];
};

export function MarkdownInlines({ nodes, modifiers }: MarkdownInlinesProps) {
  const { t } = useTranslation();
  const { onLinkPress } = useMarkdownRender();
  const [revealed, setRevealed] = useState(() => new Set<string>());

  if (nodes.length === 0) return null;
  if (nodes.length === 1 && nodes[0].type === "Image" && !nodes[0].isInline) {
    return <MarkdownImage node={nodes[0]} />;
  }

  const render = (node: MarkdownInline, key: string): ReactNode => {
    switch (node.type) {
      case "Text":
        return node.content;
      case "SoftBreak":
        return " ";
      case "LineBreak":
        return "\n";
      case "Strong":
        return (
          <Text key={key} modifiers={[bold()]}>
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "Emphasis":
        return (
          <Text key={key} modifiers={[italic()]}>
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "Strikethrough":
        return (
          <Text
            key={key}
            modifiers={[strikethrough({ isActive: true, pattern: "solid" })]}
          >
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "Underline":
        return (
          <Text
            key={key}
            modifiers={[underline({ isActive: true, pattern: "solid" })]}
          >
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "Code":
        return (
          <Text
            key={key}
            modifiers={[
              fontStyle("callout", { design: "monospaced" }),
              fill(color.tertiaryFill, "control"),
            ]}
          >
            {node.content}
          </Text>
        );
      case "Link":
        return (
          <Text
            key={key}
            modifiers={[
              foregroundStyle({ type: "color", color: color.link }),
              underline({ isActive: true, pattern: "solid" }),
              onTapGesture(() => {
                if (onLinkPress) onLinkPress(node.url);
                else void Linking.openURL(node.url);
              }),
            ]}
          >
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "Image":
        return (
          <Text key={key} modifiers={[fontStyle("body"), fg.secondary]}>
            {t("markdown.imagesNotSupported")}
          </Text>
        );
      case "Spoiler": {
        const open = revealed.has(key);
        return (
          <Text
            key={key}
            modifiers={[
              accessibilityLabel(
                open ? t("markdown.spoilerHide") : t("markdown.spoilerShow"),
              ),
              ...(open ? [] : [redacted("placeholder")]),
              onTapGesture(() => {
                setRevealed((current) => {
                  const next = new Set(current);
                  if (open) next.delete(key);
                  else next.add(key);
                  return next;
                });
              }),
            ]}
          >
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      }
      case "Highlight":
        return (
          <Text key={key} modifiers={[fill(color.warning, "control")]}>
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "Superscript":
      case "Subscript":
        return (
          <Text key={key} modifiers={[fontStyle("caption2")]}>
            {node.children.map((child, index) =>
              render(child, `${key}-${index}`),
            )}
          </Text>
        );
      case "LatexMathInline":
      case "LatexMathDisplay":
        return (
          <Text key={key} modifiers={[font({ design: "monospaced" })]}>
            {node.content}
          </Text>
        );
      default:
        return null;
    }
  };

  return (
    <Text modifiers={[...wrapText, ...(modifiers ?? [])]}>
      {nodes.map((node, index) =>
        render(node, `${node.type}-${node.range.start}-${index}`),
      )}
    </Text>
  );
}

type MarkdownInlineProps = {
  node: MarkdownInline;
};

export function MarkdownInline({ node }: MarkdownInlineProps) {
  return <MarkdownInlines nodes={[node]} />;
}
