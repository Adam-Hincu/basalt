import { TextReveal } from "@/components/text-reveal";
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
import { NoteMarkdown } from "@/pages/note/components/note-markdown";
import { GENERATE_NOTES_TEMPLATE } from "@/pages/note/generate-template";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import {
  Button,
  Divider,
  Group,
  Host,
  Label,
  Rectangle,
  ScrollView,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  buttonStyle,
  controlSize,
  disabled,
  frame,
  geometryGroup,
  multilineTextAlignment,
  opacity,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";

const noteContentSeparator = space.xxxl;
/** largeTitle first lines carry extra top leading — trim from the spacer below the divider. */
const noteHeadingTopInset = space.md;

function generateLayoutAnimation(delay = 0) {
  const motion = Animation.interpolatingSpring({
    duration: 0.58,
    bounce: 0,
    initialVelocity: 3,
  });
  return delay > 0 ? motion.delay(delay) : motion;
}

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
  const note = getNote(id);
  const hasMarkdown = Boolean(note?.meta.hasMarkdown);
  const description = note?.meta.description?.trim() ?? "";
  const [generatedSource, setGeneratedSource] = useState<string | null>(null);

  useEffect(() => {
    setGeneratedSource(null);
  }, [id]);

  const showGeneratedNotes = !hasMarkdown && generatedSource !== null;

  function generateNotes() {
    setGeneratedSource(GENERATE_NOTES_TEMPLATE);
  }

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
              <VStack
                alignment="leading"
                spacing={0}
                modifiers={[
                  flexLeading,
                  frame({ minWidth: 0, maxWidth: Infinity }),
                  animation(generateLayoutAnimation(), showGeneratedNotes),
                ]}
              >
                {note ? (
                  <NoteAudioPlayer
                    source={note.audio}
                    durationMs={note.meta.audioDurationMs}
                  />
                ) : null}
                {noteSeparatorSpacer(space.lg)}
                <ZStack
                  alignment="topLeading"
                  modifiers={[
                    flexLeading,
                    frame({ minWidth: 0, maxWidth: Infinity }),
                    animation(generateLayoutAnimation(), showGeneratedNotes),
                    geometryGroup(),
                  ]}
                >
                  <Group
                    modifiers={[
                      flexLeading,
                      opacity(showGeneratedNotes ? 0 : 1),
                      disabled(showGeneratedNotes),
                      animation(generateLayoutAnimation(), showGeneratedNotes),
                    ]}
                  >
                    <Button
                      onPress={generateNotes}
                      modifiers={[
                        buttonStyle("glassProminent"),
                        controlSize("large"),
                        brandTint,
                        buttonBorder.automatic,
                        disabled(showGeneratedNotes),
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
                  </Group>
                  <VStack
                    alignment="leading"
                    spacing={0}
                    modifiers={[flexLeading]}
                  >
                    <Rectangle
                      modifiers={[
                        frame({
                          height: showGeneratedNotes
                            ? noteContentSeparator - space.lg
                            : 0,
                          maxWidth: Infinity,
                        }),
                        opacity(0),
                        animation(generateLayoutAnimation(), showGeneratedNotes),
                      ]}
                    />
                    <Group
                      modifiers={[
                        flexLeading,
                        opacity(showGeneratedNotes ? 1 : 0),
                        animation(
                          generateLayoutAnimation(0.04),
                          showGeneratedNotes,
                        ),
                      ]}
                    >
                      <Divider modifiers={[flexLeading]} />
                    </Group>
                    <Rectangle
                      modifiers={[
                        frame({
                          height: showGeneratedNotes
                            ? noteContentSeparator - noteHeadingTopInset
                            : 0,
                          maxWidth: Infinity,
                        }),
                        opacity(0),
                        animation(generateLayoutAnimation(), showGeneratedNotes),
                      ]}
                    />
                    {generatedSource ? (
                      <TextReveal text={generatedSource} markdown />
                    ) : null}
                  </VStack>
                </ZStack>
              </VStack>
            )}
          </VStack>
        </ScrollView>
      </Host>
    </>
  );
}
