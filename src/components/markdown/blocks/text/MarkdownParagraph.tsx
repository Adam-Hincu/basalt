import type { ParagraphNode } from "@/api/markdown";

import { MarkdownInlines } from "../../MarkdownInline";

export function MarkdownParagraph({ node }: { node: ParagraphNode }) {
  return <MarkdownInlines nodes={node.children} />;
}
