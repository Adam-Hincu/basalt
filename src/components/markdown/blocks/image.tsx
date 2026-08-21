import { color, fg, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { MdCaptioned, MdSurface } from "../shared";
import { Image, Text, VStack } from "@expo/ui/swift-ui";
import { multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";

export function MdImage({
  alt,
  caption,
  title,
}: {
  url?: string;
  alt?: string | null;
  caption?: string;
  title?: string | null;
}) {
  const { t } = useTranslation();
  const figureCaption = caption ?? title ?? undefined;

  return (
    <MdCaptioned alignment="center" caption={figureCaption}>
      <MdSurface
        alignment="center"
        label={alt ?? undefined}
        inset={{ x: "lg", y: "xxxl" }}
        spacing="sm"
      >
        <VStack alignment="center" spacing={space.sm}>
          <Image
            systemName="photo.slash"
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
      </MdSurface>
    </MdCaptioned>
  );
}
