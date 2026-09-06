import type { ParagraphNode } from "@/api/markdown";
import { fg, fontStyle } from "@/constants/tokens";
import { MarkdownInlines } from "../../MarkdownInline";

type MarkdownParagraphProps = {
  node: ParagraphNode;
};

export function MarkdownParagraph({ node }: MarkdownParagraphProps) {
  return (
    <MarkdownInlines
      nodes={node.children}
      modifiers={[fontStyle("body"), fg.primary]}
    />
  );
}
