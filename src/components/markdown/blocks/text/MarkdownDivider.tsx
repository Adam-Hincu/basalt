import type { ThematicBreakNode } from "@/api/markdown";
import { flexLeading } from "@/constants/tokens";
import { Divider } from "@expo/ui/swift-ui";

type MarkdownDividerProps = {
  node: ThematicBreakNode;
};

export function MarkdownDivider({ node: _node }: MarkdownDividerProps) {
  return <Divider modifiers={[flexLeading]} />;
}
