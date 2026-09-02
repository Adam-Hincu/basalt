import type { LatexMathDisplayNode } from "@/api/markdown";
import {
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  pad,
  wrapText,
} from "@/constants/tokens";
import { Text, VStack } from "@expo/ui/swift-ui";

type MarkdownMathProps = {
  node: LatexMathDisplayNode;
};

export function MarkdownMath({ node }: MarkdownMathProps) {
  return (
    <VStack
      alignment="center"
      modifiers={[
        flexLeading,
        fill(color.secondaryGroupedBackground, "control"),
        pad.all("sm"),
      ]}
    >
      <Text
        modifiers={[
          fontStyle("body", { design: "monospaced" }),
          fg.primary,
          ...wrapText,
        ]}
      >
        {node.content}
      </Text>
    </VStack>
  );
}
