import {
  brandTint,
  buttonBorder,
  color,
  flexLeading,
  fg,
  fontStyle,
  hostStyle,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NoteAudioPlayer } from "@/pages/note/components/audio-player";
import { Button, Host, Label, Text, VStack } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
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
          spacing={space.lg}
          modifiers={[
            frame({
              minWidth: 0,
              maxWidth: Infinity,
              maxHeight: Infinity,
              alignment: "topLeading",
            }),
            padding({ top: space.xs, horizontal: space.xl }),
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
          <NoteAudioPlayer source={null} />
          <VStack
            alignment="leading"
            modifiers={[
              flexLeading,
              frame({ minWidth: 0, maxWidth: Infinity }),
            ]}
          >
            <Button
              onPress={() => {}}
              modifiers={[
                buttonStyle("glassProminent"),
                controlSize("large"),
                brandTint,
                buttonBorder.automatic,
              ]}
            >
              <Label
                title={t("note.generateNotes")}
                systemImage="brain"
                modifiers={[
                  frame({
                    minWidth: 0,
                    maxWidth: Infinity,
                    alignment: "center",
                  }),
                ]}
              />
            </Button>
          </VStack>
        </VStack>
      </Host>
    </>
  );
}
