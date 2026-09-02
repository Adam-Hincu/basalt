import type { OrderedListNode } from "@/api/markdown";
import { fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { Text, VStack } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { MarkdownListItem } from "./MarkdownListItem";
import { TaskMarker } from "./MarkdownTaskList";

type MarkdownNumberedListProps = {
  node: OrderedListNode;
};

export function MarkdownNumberedList({ node }: MarkdownNumberedListProps) {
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
              <Text
                modifiers={[
                  fontStyle("body"),
                  fg.secondary,
                  frame({ minWidth: space.xl, alignment: "trailing" }),
                ]}
              >
                {`${node.start + index}${node.delimiter}`}
              </Text>
            )
          }
        />
      ))}
    </VStack>
  );
}
