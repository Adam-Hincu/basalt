import { Markdown } from "@/components/markdown";
import {
    color,
    fg,
    fontStyle,
    hostStyle,
    pad,
    space,
    stackTitle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, Rectangle, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import {
    foregroundStyle,
    frame,
    scrollDisabled,
    textSelection,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";
import { NotePlayer } from "./components/player";
import { SummarizeButton } from "./components/summarize-button";
import { NoteToolbar } from "./components/toolbar";
import { useNoteSummarize } from "./hooks/use-note-summarize";
import { noteAudioUri } from "./notes";
import { noteTitle, type Note as NoteModel } from "./types";

export type NoteProps = {
  note: NoteModel;
};

export function Note({ note }: NoteProps) {
  const [scrubbing, setScrubbing] = useState(false);
  const { summarize, isPending, canSummarize } = useNoteSummarize(note);
  const markdown = note.markdown?.trim() || null;
  const audioUri = noteAudioUri(note);

  return (
    <>
      <Host style={hostStyle.screen}>
        <ScrollView modifiers={[scrollDisabled(scrubbing)]}>
          <VStack
            alignment="leading"
            spacing={space.lg}
            modifiers={[
              pad.x("lg"),
              pad.y("lg"),
              frame({ maxWidth: Infinity, alignment: "leading" }),
              textSelection(true),
            ]}
          >
            <VStack alignment="leading" spacing={space.xxs}>
              <Text modifiers={[fontStyle("largeTitle", { weight: "bold" }), fg.primary]}>
                {noteTitle(note)}
              </Text>
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {note.date}
              </Text>
            </VStack>
            {audioUri ? (
              <NotePlayer
                uri={audioUri}
                durationMillis={note.durationMillis}
                onScrubbingChange={setScrubbing}
              />
            ) : null}
            {markdown ? (
              <Rectangle
                modifiers={[
                  frame({ height: space.xxs / 2, maxWidth: Infinity }),
                  foregroundStyle({ type: "color", color: color.separator }),
                ]}
              />
            ) : canSummarize ? (
              <SummarizeButton onPress={summarize} pending={isPending} />
            ) : null}
            {markdown ? <Markdown source={markdown} embedded /> : null}
          </VStack>
        </ScrollView>
      </Host>
      <Stack.Title style={stackTitle.style}>{note.emoji}</Stack.Title>
      <NoteToolbar note={note} />
    </>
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
