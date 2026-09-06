import type { HeadingNode } from "@/api/markdown";
import { fg, markdownHeading } from "@/constants/tokens";
import { MarkdownInlines } from "../../MarkdownInline";

type MarkdownHeadingProps = {
  node: HeadingNode;
};

export function MarkdownHeading({ node }: MarkdownHeadingProps) {
  return (
    <MarkdownInlines
      nodes={node.children}
      modifiers={[
        ...markdownHeading[node.level],
        node.level === 6 ? fg.secondary : fg.primary,
      ]}
    />
  );
}
