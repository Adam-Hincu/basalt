import { fg, fontStyle, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Image, Text, VStack } from "@expo/ui/swift-ui";
import { frame, multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";

/**
 * Empty library state — mirrors SwiftUI `ContentUnavailableView` layout
 * (large symbol, title, description) centered over an empty list.
 */
export function HomeEmptyState() {
  const { t } = useTranslation();

  return (
    <VStack
      alignment="center"
      spacing={space.lg}
      modifiers={[pad.x("xl"), frame({ maxWidth: Infinity })]}
    >
      <Image
        systemName="waveform"
        modifiers={[fontStyle("largeTitle"), fg.tertiary]}
      />
      <VStack alignment="center" spacing={space.xs}>
        <Text
          modifiers={[
            fontStyle("title2"),
            fg.primary,
            multilineTextAlignment("center"),
          ]}
        >
          {t("home.emptyTitle")}
        </Text>
        <Text
          modifiers={[
            fontStyle("body"),
            fg.secondary,
            multilineTextAlignment("center"),
          ]}
        >
          {t("home.empty")}
        </Text>
      </VStack>
    </VStack>
  );
}
