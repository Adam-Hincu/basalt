import type { HeadingNode } from "@/api/markdown";
import { fg, fontStyle, type TextStyleName } from "@/constants/tokens";
import { MarkdownInlines } from "../MarkdownInline";

const headingStyle: Record<HeadingNode["level"], TextStyleName> = {
  1: "largeTitle",
  2: "title",
  3: "title2",
  4: "title3",
  5: "headline",
  6: "subheadline",
};

type MarkdownHeadingProps = {
  node: HeadingNode;
};

export function MarkdownHeading({ node }: MarkdownHeadingProps) {
  return (
    <MarkdownInlines
      nodes={node.children}
      modifiers={[fontStyle(headingStyle[node.level]), fg.primary]}
    />
  );
}
