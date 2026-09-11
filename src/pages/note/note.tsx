import { TextReveal } from "@/components/text-reveal";
import {
  brandTint,
  buttonBorder,
  color,
  flexLeading,
  hostStyle,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NoteAudioPlayer } from "@/pages/note/components/audio-player";
import {
  NoteHeading,
  noteBodyRevealDelay,
} from "@/pages/note/components/note-heading";
import { NoteMarkdown } from "@/pages/note/components/note-markdown";
import { GENERATE_NOTES_TEMPLATE } from "@/pages/note/generate-template";
import { splitGeneratedNote } from "@/pages/note/split-generated-note";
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
  opacity,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useEffect, useMemo, useState } from "react";

const noteContentSeparator = space.xxxl;
/** largeTitle first lines carry extra top leading — trim from the spacer below the divider. */
const noteHeadingTopInset = space.md;

const generateChromeMotion = Animation.interpolatingSpring({
  duration: 0.32,
  bounce: 0,
});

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

  const generated = useMemo(
    () => (generatedSource ? splitGeneratedNote(generatedSource) : null),
    [generatedSource],
  );
  const showGeneratedNotes = generated !== null;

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
            <NoteHeading
              title={note?.meta.title ?? ""}
              description={description}
              revealed={generated}
            />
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
                  ]}
                >
                  <Group
                    modifiers={[
                      flexLeading,
                      opacity(showGeneratedNotes ? 0 : 1),
                      animation(generateChromeMotion, showGeneratedNotes),
                      geometryGroup(),
                      disabled(showGeneratedNotes),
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
                    <Group
                      modifiers={[
                        animation(generateChromeMotion, showGeneratedNotes),
                        geometryGroup(),
                      ]}
                    >
                      {noteSeparatorSpacer(
                        showGeneratedNotes
                          ? noteContentSeparator - space.lg
                          : 0,
                      )}
                    </Group>
                    <Divider
                      modifiers={[
                        flexLeading,
                        opacity(showGeneratedNotes ? 1 : 0),
                        animation(generateChromeMotion, showGeneratedNotes),
                        geometryGroup(),
                      ]}
                    />
                    <Group
                      modifiers={[
                        animation(generateChromeMotion, showGeneratedNotes),
                        geometryGroup(),
                      ]}
                    >
                      {noteSeparatorSpacer(
                        showGeneratedNotes
                          ? noteContentSeparator - noteHeadingTopInset
                          : 0,
                      )}
                    </Group>
                    {generated?.body ? (
                      <TextReveal
                        text={generated.body}
                        markdown
                        delay={noteBodyRevealDelay(generated)}
                      />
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
