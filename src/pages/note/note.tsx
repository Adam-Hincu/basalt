import {
  color,
  flexLeading,
  fg,
  fontStyle,
  hostStyle,
  space,
  wrapText,
  keepHostView,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { NoteAudioPlayer } from "@/pages/note/components/audio-player";
import { NoteMarkdown } from "@/pages/note/components/note-markdown";
import { notes, useNote } from "@/api/notes";
import { selection, tapLight } from "@/haptics";
import { GeneratePanel } from "@/pages/note/components/generate-panel";
import { formatDuration } from "@/pages/shared/notes-list";
import * as Clipboard from "expo-clipboard";
import { Share } from "react-native";
import {
  Divider,
  Host,
  Rectangle,
  ScrollView,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  frame,
  multilineTextAlignment,
  opacity,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter } from "expo-router";
import { useMemo } from "react";

const noteContentSeparator = space.xxxl;
/** largeTitle first lines carry extra top leading — trim from the spacer below the divider. */
const noteHeadingTopInset = space.md;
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

export function NotePage({ id }: NotePageProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const note = useNote(id);
  const hasMarkdown = note?.kind === "note";
  const description = note?.description?.trim() ?? "";
  const audio = useMemo(
    () => (note ? { uri: notes.audioUri(note) } : null),
    // The audio file never changes for a note.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [note?.id],
  );
  const recorded = note
    ? new Intl.DateTimeFormat(i18n.language, { dateStyle: "medium", timeStyle: "short" }).format(new Date(note.createdAt))
    : "";

  const share = async () => {
    if (!note) return;
    const body = notes.readMarkdown(note.id) ?? "";
    await Share.share({ title: note.title, message: body || note.title });
  };

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      {note ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Menu icon="ellipsis" accessibilityLabel={t("note.menu")}>
            <Stack.Toolbar.MenuAction
              icon={note.pinned ? "pin.slash" : "pin"}
              onPress={() => {
                selection();
                notes.setPinned(note.id, !note.pinned);
              }}
            >
              {note.pinned ? t("actions.unpin") : t("actions.pin")}
            </Stack.Toolbar.MenuAction>
            {hasMarkdown ? (
              <Stack.Toolbar.MenuAction
                icon="doc.on.doc"
                onPress={() => {
                  tapLight();
                  void Clipboard.setStringAsync(notes.readMarkdown(note.id) ?? "");
                }}
              >
                {t("note.copyText")}
              </Stack.Toolbar.MenuAction>
            ) : null}
            {hasMarkdown ? (
              <Stack.Toolbar.MenuAction icon="square.and.arrow.up" onPress={() => void share()}>
                {t("note.share")}
              </Stack.Toolbar.MenuAction>
            ) : null}
            <Stack.Toolbar.MenuAction
              icon="trash"
              destructive
              onPress={() => {
                tapLight();
                notes.trash(note.id);
                router.back();
              }}
            >
              {t("note.delete")}
            </Stack.Toolbar.MenuAction>
          </Stack.Toolbar.Menu>
        </Stack.Toolbar>
      ) : null}
      <Host
        style={hostStyle.screen}
        seedColor={color.tint}
        {...keepHostView}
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
                {note?.title ?? t("note.missing")}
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
              {note ? (
                <Text modifiers={[fontStyle("footnote"), fg.tertiary, ...wrapText]}>
                  {`${recorded} · ${formatDuration(note.durationMs)}`}
                </Text>
              ) : null}
            </VStack>
            {note && audio && hasMarkdown ? (
              <VStack
                alignment="leading"
                spacing={0}
                modifiers={[
                  flexLeading,
                  frame({ minWidth: 0, maxWidth: Infinity }),
                ]}
              >
                <NoteAudioPlayer source={audio} durationMs={note.durationMs} />
                {noteSeparatorSpacer(noteContentSeparator)}
                <Divider modifiers={[flexLeading]} />
                {noteSeparatorSpacer(
                  noteContentSeparator - noteHeadingTopInset,
                )}
                <NoteMarkdown noteId={note.id} version={note.updatedAt} />
              </VStack>
            ) : (
              <>
                {note && audio ? (
                  <NoteAudioPlayer source={audio} durationMs={note.durationMs} />
                ) : null}
                {note && !note.trashedAt ? <GeneratePanel note={note} /> : null}
              </>
            )}
          </VStack>
        </ScrollView>
      </Host>
    </>
  );
}
