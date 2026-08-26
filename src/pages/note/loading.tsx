import {
  fg,
  fontStyle,
  hostStyle,
  pad,
  space,
  stackTitle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ContentLoading } from "@/pages/shared/loading";
import { Host, Text, VStack } from "@expo/ui/swift-ui";
import { Stack, useRouter } from "expo-router";

export function NoteLoading() {
  const { t } = useTranslation();

  return (
    <Host style={hostStyle.screen}>
      <ContentLoading label={t("note.loadingContent")} />
    </Host>
  );
}

export function NoteNotFound() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <>
      <Host style={hostStyle.screen}>
        <VStack
          alignment="leading"
          spacing={space.sm}
          modifiers={[pad.all("lg")]}
        >
          <Text modifiers={[fontStyle("title2"), fg.primary]}>
            {t("note.notFoundTitle")}
          </Text>
          <Text modifiers={[fontStyle("body"), fg.secondary]}>
            {t("note.notFoundBody")}
          </Text>
        </VStack>
      </Host>
      <Stack.Title style={stackTitle.style}>{t("note.notFoundTitle")}</Stack.Title>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="chevron.backward"
          accessibilityLabel={t("note.back")}
          onPress={() => {
            router.back();
          }}
        />
      </Stack.Toolbar>
    </>
  );
}
