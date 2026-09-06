import type { ListItemNode, UnorderedListNode } from "@/api/markdown";
import { toInlineText } from "@/api/markdown";
import { brandTint, flexLeading, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, VStack } from "@expo/ui/swift-ui";
import { buttonStyle, labelStyle } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";
import { useMarkdownRender } from "../context";
import { MarkdownListItem } from "./MarkdownListItem";

type MarkdownTaskListProps = {
  node: UnorderedListNode | { type: "OrderedList"; tight: boolean; children: ListItemNode[] };
  itemBody: (item: ListItemNode) => ReactNode;
};

export function MarkdownTaskList({ node, itemBody }: MarkdownTaskListProps) {
  return (
    <VStack
      alignment="leading"
      spacing={node.tight ? space.xxs : space.sm}
      modifiers={[flexLeading]}
    >
      {node.children.map((item, index) => (
        <MarkdownListItem
          key={`${item.range.start}-${index}`}
          marker={<TaskMarker item={item} />}
        >
          {itemBody(item)}
        </MarkdownListItem>
      ))}
    </VStack>
  );
}

export function TaskMarker({ item }: { item: ListItemNode }) {
  const { t } = useTranslation();
  const { onTaskPress } = useMarkdownRender();
  const checked = item.task?.checked === true;
  const index = item.task?.index ?? 0;

  return (
    <Button
      label={checked ? t("markdown.taskChecked") : t("markdown.taskUnchecked")}
      systemImage={checked ? "checkmark.circle.fill" : "circle"}
      modifiers={[buttonStyle("plain"), labelStyle("iconOnly"), brandTint]}
      onPress={() =>
        onTaskPress?.({
          index,
          checked: !checked,
          text: toInlineText(item),
        })
      }
    />
  );
}
