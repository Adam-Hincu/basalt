import type { HeadingNode } from "@/api/markdown";
import { fg, markdownHeading } from "@/constants/tokens";
import { fixedSize } from "@expo/ui/swift-ui/modifiers";

import { MarkdownInlines } from "../../MarkdownInline";

const wrap = fixedSize({ horizontal: false, vertical: true });

const styles = {
  1: [...markdownHeading[1], wrap],
  2: [...markdownHeading[2], wrap],
  3: [...markdownHeading[3], wrap],
  4: [...markdownHeading[4], wrap],
  5: [...markdownHeading[5], wrap],
  6: [...markdownHeading[6], fg.secondary, wrap],
};

export function MarkdownHeading({ node }: { node: HeadingNode }) {
  return <MarkdownInlines nodes={node.children} modifiers={styles[node.level]} />;
}
