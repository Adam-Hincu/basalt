import type { UnorderedListNode } from "@/api/markdown";
import { color, flexLeading, fontStyle, space } from "@/constants/tokens";
import { Image, VStack } from "@expo/ui/swift-ui";
import { MarkdownListItem } from "./MarkdownListItem";
import { TaskMarker } from "./MarkdownTaskList";

type MarkdownBulletListProps = {
  node: UnorderedListNode;
};

export function MarkdownBulletList({ node }: MarkdownBulletListProps) {
  return (
    <VStack
      alignment="leading"
      spacing={node.tight ? space.xxs : space.sm}
      modifiers={[flexLeading]}
    >
      {node.children.map((item, index) => (
        <MarkdownListItem
          key={`${item.range.start}-${index}`}
          node={item}
          marker={
            item.task ? (
              <TaskMarker item={item} />
            ) : (
              <Image
                systemName="circle.fill"
                color={color.secondaryLabel}
                modifiers={[fontStyle("caption2")]}
              />
            )
          }
        />
      ))}
    </VStack>
  );
}
