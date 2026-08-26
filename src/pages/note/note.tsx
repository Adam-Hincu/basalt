import { Markdown } from "@/components/markdown";
import {
    color,
    fg,
    fontStyle,
    hostStyle,
    pad,
    space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ContentLoading } from "@/pages/shared/loading";
import {
    Host,
    Rectangle,
    ScrollView,
    Text,
    VStack,
} from "@expo/ui/swift-ui";
import {
    foregroundStyle,
    frame,
    scrollDisabled,
    textSelection,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { NotePlayer } from "./components/player";
import { SummarizeButton } from "./components/summarize-button";
import { useNoteSummarize } from "./hooks/use-note-summarize";
import { noteAudioUri } from "./notes";
import { noteTitle, type Note as NoteModel } from "./types";

export type NoteProps = {
  note: NoteModel;
};

export function Note({ note }: NoteProps) {
  const { t } = useTranslation();
  const [scrubbing, setScrubbing] = useState(false);
  const { summarize, isPending, canSummarize } = useNoteSummarize(note);
  const markdown = note.markdown?.trim() || null;
  const audioUri = noteAudioUri(note);

  return (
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
          ) : note.hasMarkdown ? (
            <ContentLoading fill={false} label={t("note.loadingMarkdown")} />
          ) : canSummarize ? (
            <SummarizeButton onPress={summarize} pending={isPending} />
          ) : null}
          {markdown ? <Markdown source={markdown} embedded /> : null}
        </VStack>
      </ScrollView>
    </Host>
  );
}
