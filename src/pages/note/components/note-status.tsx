import {
  fg,
  flexLeading,
  fontStyle,
  insetGroupedSurface,
  pad,
  prominentButton,
  secondaryButton,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  ProgressView,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  controlSize,
  fixedSize,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";

/** Card under the player of a recording that has no notes yet. */
export function GenerateCard({
  generating,
  onGenerate,
  onStop,
}: {
  generating: boolean;
  onGenerate: () => void;
  onStop: () => void;
}) {
  const { t } = useTranslation();

  return (
    <HStack
      spacing={space.md}
      alignment="center"
      modifiers={[
        pad.all("lg"),
        flexLeading,
        ...insetGroupedSurface(),
        animation(Animation.default, generating),
      ]}
    >
      {generating ? (
        <>
          <ProgressView modifiers={[progressViewStyle("circular")]} />
          <Text modifiers={[fontStyle("body"), fg.primary, ...wrapText]}>
            {t("note.generating.title")}
          </Text>
          <Button
            label={t("note.generating.stop")}
            onPress={onStop}
            modifiers={[
              ...secondaryButton,
              controlSize("large"),
              fixedSize(),
            ]}
          />
        </>
      ) : (
        <>
          <VStack
            alignment="leading"
            spacing={space.xxs}
            modifiers={[flexLeading]}
          >
            <Text modifiers={[fontStyle("headline"), fg.primary, ...wrapText]}>
              {t("note.draft.title")}
            </Text>
            <Text
              modifiers={[fontStyle("subheadline"), fg.secondary, ...wrapText]}
            >
              {t("note.draft.description")}
            </Text>
          </VStack>
          <Button
            label={t("note.draft.generate")}
            onPress={onGenerate}
            modifiers={[
              ...prominentButton,
              controlSize("large"),
              fixedSize(),
            ]}
          />
        </>
      )}
    </HStack>
  );
}
