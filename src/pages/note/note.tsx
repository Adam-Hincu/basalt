import { Markdown } from "@/components/markdown";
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
import draftMeta from "@/pages/shared/placeholder-data/drafts/b2e91c04-7a58-4f16-93d0-8e4a1c5b7023/meta.json";
import noteMeta from "@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/meta.json";
import { Button, Host, Label, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  frame,
  multilineTextAlignment,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";

const noteAudio = require("@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/audio.wav");
const draftAudio = require("@/pages/shared/placeholder-data/drafts/b2e91c04-7a58-4f16-93d0-8e4a1c5b7023/audio.wav");

export type NotePageProps = {
  id: string;
};

function getNote(id: string) {
  if (id === noteMeta.id) {
    return { meta: noteMeta, audio: noteAudio };
  }
  if (id === draftMeta.id) {
    return { meta: draftMeta, audio: draftAudio };
  }
  return null;
}

export function NotePage({ id }: NotePageProps) {
  const { t } = useTranslation();
  const note = getNote(id);
  const markdown = note?.meta.placeholderMetroJsonLoader.trim() ?? "";

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host
        style={hostStyle.screen}
        seedColor={color.tint}
        collapsable={false}
      >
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
              flexLeading,
              padding({
                top: space.xs,
                horizontal: space.xl,
                bottom: space.xxxl,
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
              {note?.meta.title ?? ""}
            </Text>
            {note ? <NoteAudioPlayer source={note.audio} /> : null}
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
      </Host>
    </>
  );
}
