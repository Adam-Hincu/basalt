import type {
  ListItemNode,
  OrderedListNode,
  UnorderedListNode,
} from "@/api/markdown";
import { color, fg, markdownList, space } from "@/constants/tokens";
import { HStack, Image, Text, VStack } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

import { TaskMarker } from "./TaskMarker";

const bullet = [markdownList.bulletOffset];
const number = [
  fg.secondary,
  frame({ minWidth: space.xl, alignment: "trailing" }),
];

type MarkdownListProps = {
  node: OrderedListNode | UnorderedListNode;
  itemBody: (item: ListItemNode) => ReactNode;
};

/** Bullets, numbers, or checkboxes, each beside its item. */
export function MarkdownList({ node, itemBody }: MarkdownListProps) {
  return (
    <VStack alignment="leading" spacing={markdownList.itemSpacing}>
      {node.children.map((item, index) => (
        <HStack
          key={index}
          alignment={item.task ? "firstTextBaseline" : "top"}
          spacing={markdownList.markerSpacing}
        >
          {item.task ? (
            <TaskMarker item={item} />
          ) : node.type === "OrderedList" ? (
            <Text modifiers={number}>
              {`${node.start + index}${node.delimiter}`}
            </Text>
          ) : (
            <Image
              systemName="circle.fill"
              size={markdownList.bulletSize}
              color={color.secondaryLabel}
              modifiers={bullet}
            />
          )}
          {item.children.length > 1 ? (
            <VStack alignment="leading" spacing={markdownList.blockSpacing}>
              {itemBody(item)}
            </VStack>
          ) : (
            itemBody(item)
          )}
        </HStack>
      ))}
    </VStack>
  );
}
