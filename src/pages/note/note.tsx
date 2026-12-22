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
import { useScreenInPlace } from "@/navigation/use-screen-in-place";
import { NoteAudioPlayer } from "@/pages/note/components/audio-player";
import { NoteMarkdown } from "@/pages/note/components/note-markdown";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import {
  Button,
  Divider,
  Host,
  Label,
  Rectangle,
  ScrollView,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  frame,
  multilineTextAlignment,
  opacity,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";

const noteContentSeparator = space.xxxl;
/** largeTitle first lines carry extra top leading — trim from the spacer below the divider. */
const noteHeadingTopInset = space.md;
const noteAudio = require("@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/audio.wav");
const draftAudio = require("@/pages/shared/placeholder-data/drafts/b2e91c04-7a58-4f16-93d0-8e4a1c5b7023/audio.wav");

function noteSeparatorSpacer(height: number) {
  return (
    <Rectangle
      modifiers={[
        frame({ height, maxWidth: Infinity }),
        opacity(0),
      ]}
    />
  );
}

export type NotePageProps = {
  id: string;
};

function getNote(id: string) {
  const note = notes.find((item) => item.id === id);
  if (note) {
    return { meta: note, audio: noteAudio };
  }
  const draft = drafts.find((item) => item.id === id);
  if (draft) {
    return { meta: draft, audio: draftAudio };
  }
  return null;
}

export function NotePage({ id }: NotePageProps) {
  const { t } = useTranslation();
  const inPlace = useScreenInPlace();
  const note = getNote(id);
  const hasMarkdown = Boolean(note?.meta.hasMarkdown);
  const description = note?.meta.description?.trim() ?? "";

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      {inPlace ? (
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
              <VStack
                alignment="leading"
                spacing={space.xs}
                modifiers={[flexLeading]}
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
                {description ? (
                  <Text
                    modifiers={[
                      fontStyle("body"),
                      fg.secondary,
                      multilineTextAlignment("leading"),
                      ...wrapText,
                    ]}
                  >
                    {description}
                  </Text>
                ) : null}
              </VStack>
              {note && hasMarkdown ? (
                <VStack
                  alignment="leading"
                  spacing={0}
                  modifiers={[
                    flexLeading,
                    frame({ minWidth: 0, maxWidth: Infinity }),
                  ]}
                >
                  <NoteAudioPlayer
                    source={note.audio}
                    durationMs={note.meta.audioDurationMs}
                  />
                  {noteSeparatorSpacer(noteContentSeparator)}
                  <Divider modifiers={[flexLeading]} />
                  {noteSeparatorSpacer(
                    noteContentSeparator - noteHeadingTopInset,
                  )}
                  <NoteMarkdown noteId={note.meta.id} />
                </VStack>
              ) : (
                <>
                  {note ? (
                    <NoteAudioPlayer
                      source={note.audio}
                      durationMs={note.meta.audioDurationMs}
                    />
                  ) : null}
                  {!hasMarkdown ? (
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
                          buttonStyle("borderedProminent"),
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
                  ) : null}
                </>
              )}
            </VStack>
          </ScrollView>
        </Host>
      ) : null}
    </>
  );
}
