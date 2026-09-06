import type { ListItemNode, OrderedListNode } from "@/api/markdown";
import { fg, flexLeading, fontStyle, markdownList, selectable, space } from "@/constants/tokens";
import { SelectableText } from "@/components/ui/selectable-text";
import { VStack } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";
import { MarkdownListItem } from "./MarkdownListItem";
import { TaskMarker } from "./MarkdownTaskList";

type MarkdownNumberedListProps = {
  node: OrderedListNode;
  itemBody: (item: ListItemNode) => ReactNode;
};

export function MarkdownNumberedList({ node, itemBody }: MarkdownNumberedListProps) {
  return (
    <VStack
      alignment="leading"
      spacing={markdownList.itemSpacing}
      modifiers={[flexLeading]}
    >
      {node.children.map((item, index) => (
        <MarkdownListItem
          key={`${item.range.start}-${index}`}
          marker={
            item.task ? (
              <TaskMarker item={item} />
            ) : (
              <SelectableText
                wrap={false}
                modifiers={[
                  fontStyle("body"),
                  fg.secondary,
                  selectable,
                  frame({ minWidth: space.xl, alignment: "trailing" }),
                ]}
              >
                {`${node.start + index}${node.delimiter}`}
              </SelectableText>
            )
          }
        >
          {itemBody(item)}
        </MarkdownListItem>
      ))}
    </VStack>
  );
}
