import type { ImageNode } from "@/api/markdown";
import { color, fg, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { MarkdownCaptioned, MarkdownSurface } from "../../surface";
import { Image, Text, VStack } from "@expo/ui/swift-ui";
import { multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";

type MarkdownImageProps = {
  node: ImageNode;
};

export function MarkdownImage({ node }: MarkdownImageProps) {
  const { t } = useTranslation();
  const alt = node.alt.trim() || undefined;

  return (
    <MarkdownCaptioned alignment="center" caption={alt}>
      <MarkdownSurface
        alignment="center"
        label={alt}
        inset={{ x: "lg", y: "xxxl" }}
        spacing="sm"
      >
        <VStack alignment="center" spacing={space.sm}>
          <Image
            systemName="photo.badge.exclamationmark"
            color={color.destructive}
            modifiers={[fontStyle("title2")]}
          />
          <Text
            modifiers={[
              fontStyle("subheadline", { weight: "medium" }),
              fg.destructive,
              multilineTextAlignment("center"),
            ]}
          >
            {t("markdown.imageUnsupported")}
          </Text>
        </VStack>
      </MarkdownSurface>
    </MarkdownCaptioned>
  );
}
