import type { CodeBlockNode } from "@/api/markdown";
import {
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  pad,
  space,
  wrapText,
} from "@/constants/tokens";
import { Text, VStack } from "@expo/ui/swift-ui";

type MarkdownCodeBlockProps = {
  node: CodeBlockNode;
};

export function MarkdownCodeBlock({ node }: MarkdownCodeBlockProps) {
  return (
    <VStack
      alignment="leading"
      spacing={space.xs}
      modifiers={[
        flexLeading,
        fill(color.secondaryGroupedBackground, "control"),
        pad.all("sm"),
      ]}
    >
      {node.language ? (
        <Text modifiers={[fontStyle("caption"), fg.secondary]}>
          {node.language}
        </Text>
      ) : null}
      <Text
        modifiers={[
          fontStyle("callout", { design: "monospaced" }),
          fg.primary,
          ...wrapText,
        ]}
      >
        {node.content.replace(/\n$/, "")}
      </Text>
    </VStack>
  );
}
