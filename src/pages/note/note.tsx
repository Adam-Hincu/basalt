import {
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  noteSwitch,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { NoteAudioPlayer } from "@/pages/note/components/audio-player";
import { NoteChat } from "@/pages/note/components/note-chat";
import { NoteMarkdown } from "@/pages/note/components/note-markdown";
import { GenerateBar, NoteOutline } from "@/pages/note/components/note-status";
import { useNoteChat } from "@/pages/note/use-note-chat";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import {
  Divider,
  Host,
  Picker,
  ScrollView,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  frame,
  multilineTextAlignment,
  padding,
  pickerStyle,
  tag,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";

const noteAudio = require("@/pages/shared/placeholder-data/notes/6f4c2a18-9b70-4e31-8d5a-2c19e0b7f441/audio.wav");
const draftAudio = require("@/pages/shared/placeholder-data/drafts/b2e91c04-7a58-4f16-93d0-8e4a1c5b7023/audio.wav");

/** How long the placeholder generation takes. */
const PLACEHOLDER_GENERATION_MS = 4000;

type NoteView = "note" | "chat";
type Analysis = "none" | "generating" | "done";

function getNote(id: string) {
  const note = notes.find((item) => item.id === id);
  if (note) return { meta: note, audio: noteAudio };
  const draft = drafts.find((item) => item.id === id);
  if (draft) return { meta: draft, audio: draftAudio };
  return null;
}

function formatDay(value: string, locale: string) {
  const date = new Date(value);
  const thisYear = date.getFullYear() === new Date().getFullYear();
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    ...(thisYear ? {} : { year: "numeric" }),
  }).format(date);
}

/** Note | Chat, centered in the navigation bar. */
function NoteSwitch({
  view,
  onChange,
}: {
  view: NoteView;
  onChange: (view: NoteView) => void;
}) {
  const { t } = useTranslation();

  return (
    <Host style={noteSwitch}>
      <Picker<NoteView>
        selection={view}
        onSelectionChange={onChange}
        modifiers={[
          pickerStyle("segmented"),
          accessibilityLabel(t("note.view.label")),
        ]}
      >
        <Text modifiers={[tag("note")]}>{t("note.view.note")}</Text>
        <Text modifiers={[tag("chat")]}>{t("note.view.chat")}</Text>
      </Picker>
    </Host>
  );
}

export type NotePageProps = {
  id: string;
};

/**
 * A recording. Before it is analyzed the audio sits over an empty outline of
 * the notes, with the generate button within reach; after that, the notes are
 * on one side and their conversation on the other.
 */
export function NotePage({ id }: NotePageProps) {
  const { t, i18n } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();
  const note = getNote(id);
  const title = note?.meta.title ?? "";
  const day = note ? formatDay(note.meta.date, i18n.language) : "";
  const [view, setView] = useState<NoteView>("note");
  const [analysis, setAnalysis] = useState<Analysis>(
    note?.meta.hasMarkdown ? "done" : "none",
  );
  const chat = useNoteChat(id);

  useEffect(() => {
    if (analysis !== "generating") return;
    const timer = setTimeout(
      () => setAnalysis("done"),
      PLACEHOLDER_GENERATION_MS,
    );
    return () => clearTimeout(timer);
  }, [analysis]);

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      {analysis === "done" ? (
        <Stack.Title asChild>
          <NoteSwitch view={view} onChange={setView} />
        </Stack.Title>
      ) : null}
      {/* No `seedColor`: the spinners would inherit it. */}
      <Host style={hostStyle.screen}>
        {view === "chat" ? (
          <NoteChat
            title={title}
            messages={chat.messages}
            answering={chat.answering}
            onSend={chat.send}
          />
        ) : (
          <ZStack alignment="bottom">
            <ScrollView
              modifiers={[
                frame({ minWidth: 0, maxWidth: Infinity, maxHeight: Infinity }),
              ]}
            >
              <VStack
                alignment="leading"
                spacing={space.xl}
                modifiers={[
                  flexLeading,
                  padding({
                    top: space.xs,
                    horizontal: space.xl,
                    // Clears the bar at the bottom, and the button above it.
                    bottom:
                      aboveSafeArea +
                      space.xxxl +
                      (analysis === "done" ? 0 : space.xxxl * 2),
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
                    {title}
                  </Text>
                  {note ? (
                    <Text modifiers={[fontStyle("body"), fg.secondary]}>
                      {analysis === "none"
                        ? t("note.draft.subtitle", { date: day })
                        : day}
                    </Text>
                  ) : null}
                </VStack>
                {note ? (
                  <NoteAudioPlayer
                    source={note.audio}
                    durationMs={note.meta.audioDurationMs}
                  />
                ) : null}
                {note && analysis === "done" ? (
                  <>
                    <Divider />
                    <NoteMarkdown noteId={note.meta.id} />
                  </>
                ) : null}
                {note && analysis !== "done" ? <NoteOutline /> : null}
              </VStack>
            </ScrollView>
            {note && analysis !== "done" ? (
              <GenerateBar
                generating={analysis === "generating"}
                onGenerate={() => setAnalysis("generating")}
                onStop={() => setAnalysis("none")}
              />
            ) : null}
          </ZStack>
        )}
      </Host>
    </>
  );
}
