import { color, fg, fontStyle, hostStyle, space, wrapText } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, Text, VStack } from "@expo/ui/swift-ui";
import {
  frame,
  multilineTextAlignment,
  padding,
} from "@expo/ui/swift-ui/modifiers";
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
        <VStack
          alignment="leading"
          modifiers={[
            frame({
              minWidth: 0,
              maxWidth: Infinity,
              maxHeight: Infinity,
              alignment: "topLeading",
            }),
            padding({ top: space.xs, horizontal: "default" }),
          ]}
        >
          <Text
            modifiers={[
              fontStyle("largeTitle", { weight: "bold" }),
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
