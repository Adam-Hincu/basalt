import { getItem } from "@/api/library";
import { Markdown } from "@/components/markdown";
import {
  ContentUnavailable,
  EmptyState,
} from "@/components/ui/empty-state";
import {
  brandTint,
  buttonBorder,
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NoteAudioPlayer } from "@/pages/note/components/audio-player";
import { Button, Host, Label, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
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

export function NotePage({ id }: NotePageProps) {
  const { t } = useTranslation();
  const item = getItem(id);
  const markdown = item?.markdown?.trim() ?? "";

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        {item ? (
          <ScrollView
            modifiers={[
              frame({
                minWidth: 0,
                maxWidth: Infinity,
                maxHeight: Infinity,
              }),
            ]}
          >
            <VStack
              alignment="leading"
              spacing={space.lg}
              modifiers={[
                frame({
                  minWidth: 0,
                  maxWidth: Infinity,
                  alignment: "topLeading",
                }),
                padding({
                  top: space.xs,
                  horizontal: space.xl,
                  bottom: space.xl,
                }),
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
                {item.title}
              </Text>
              <NoteAudioPlayer source={item.audio} />
              {markdown ? (
                <Markdown source={markdown} hosted={false} />
              ) : (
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
              )}
            </VStack>
          </ScrollView>
        ) : (
          <EmptyState>
            <ContentUnavailable
              title={t("note.missing.title")}
              description={t("note.missing.description")}
              systemImage="note.text"
            />
          </EmptyState>
        )}
      </Host>
    </>
  );
}
