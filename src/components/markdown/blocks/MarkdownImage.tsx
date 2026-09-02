import type { ImageNode } from "@/api/markdown";
import {
  color,
  fg,
  fill,
  flexLeading,
  fontStyle,
  pad,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Text, VStack } from "@expo/ui/swift-ui";

type MarkdownImageProps = {
  node: ImageNode;
  inline?: boolean;
};

export function MarkdownImage({
  node: _node,
  inline = false,
}: MarkdownImageProps) {
  const { t } = useTranslation();
  const label = t("markdown.imagesNotSupported");

  if (inline) {
    return (
      <Text modifiers={[fontStyle("body"), fg.secondary]}>{label}</Text>
    );
  }

  return (
    <VStack
      alignment="center"
      modifiers={[
        flexLeading,
        fill(color.secondaryGroupedBackground, "control"),
        pad.all("sm"),
      ]}
    >
      <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>{label}</Text>
    </VStack>
  );
}
