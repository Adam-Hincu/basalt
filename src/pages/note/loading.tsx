import {
  fg,
  fontStyle,
  hostStyle,
  pad,
  space,
  stackTitle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, ProgressView, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter } from "expo-router";

export function NoteLoading() {
  const { t } = useTranslation();

  return (
    <Host style={hostStyle.screen}>
      <ProgressView
        modifiers={[
          progressViewStyle("circular"),
          frame({
            maxWidth: Infinity,
            maxHeight: Infinity,
            alignment: "center",
          }),
          accessibilityLabel(t("note.loadingContent")),
        ]}
      />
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
