import { color, fg, fontStyle, hostStyle, pad, wrapText } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, Text, VStack } from "@expo/ui/swift-ui";
import { multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";

export type NotePageProps = {
  id: string;
};

export function NotePage({ id: _id }: NotePageProps) {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <VStack alignment="leading" modifiers={[pad.system]}>
          <Text
            modifiers={[
              fontStyle("title", { weight: "bold" }),
              fg.primary,
              multilineTextAlignment("leading"),
              ...wrapText,
            ]}
          >
            {t("note.placeholder.title")}
          </Text>
        </VStack>
      </Host>
    </>
  );
}
