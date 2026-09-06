import type { ListItemNode, UnorderedListNode } from "@/api/markdown";
import { color, flexLeading, fontStyle, space } from "@/constants/tokens";
import { Image, VStack } from "@expo/ui/swift-ui";
import type { ReactNode } from "react";
import { MarkdownListItem } from "./MarkdownListItem";
import { TaskMarker } from "./MarkdownTaskList";

type MarkdownBulletListProps = {
  node: UnorderedListNode;
  itemBody: (item: ListItemNode) => ReactNode;
};

export function MarkdownBulletList({ node, itemBody }: MarkdownBulletListProps) {
  return (
    <VStack
      alignment="leading"
      spacing={node.tight ? space.xxs : space.sm}
      modifiers={[flexLeading]}
    >
      {node.children.map((item, index) => (
        <MarkdownListItem
          key={`${item.range.start}-${index}`}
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
        >
          {itemBody(item)}
        </MarkdownListItem>
      ))}
    </VStack>
  );
}
