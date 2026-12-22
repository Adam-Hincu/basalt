import { toInlineText, type ListItemNode } from "@/api/markdown";
import { fg, fontStyle, markdownList } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Image } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle } from "@expo/ui/swift-ui/modifiers";

import { useMarkdownRender } from "../../context";

const shared = [fontStyle("title2"), markdownList.taskOffset];
const plain = [buttonStyle("plain")];

/** A checkbox. It is a button only where something handles the tap. */
export function TaskMarker({ item }: { item: ListItemNode }) {
  const { t } = useTranslation();
  const { onTaskPress } = useMarkdownRender();
  const checked = item.task?.checked === true;

  const icon = (
    <Image
      systemName={checked ? "checkmark.circle.fill" : "circle"}
      modifiers={[
        ...shared,
        checked ? fg.tint : fg.quaternary,
        accessibilityLabel(
          checked ? t("markdown.taskChecked") : t("markdown.taskUnchecked"),
        ),
      ]}
    />
  );
  if (!onTaskPress) return icon;

  return (
    <Button
      modifiers={plain}
      onPress={() =>
        onTaskPress({
          index: item.task?.index ?? 0,
          checked: !checked,
          text: toInlineText(item),
        })
      }
    >
      {icon}
    </Button>
  );
}
