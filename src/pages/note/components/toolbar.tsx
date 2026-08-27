import { useErrorDialog } from "@/components/ui/error-dialog";
import { formatShareNoteMessage } from "@/constants/share";
import { useTranslation } from "@/i18n";
import { Stack, useRouter } from "expo-router";
import { Share } from "react-native";
import { noteTitle, type Note } from "../types";

export type NoteToolbarProps = {
  note?: Note;
};

function shareableMarkdown(note: Note | undefined): string | null {
  const markdown = note?.markdown?.trim();
  return markdown || null;
}

export function NoteToolbar({ note }: NoteToolbarProps) {
  const { t } = useTranslation();
  const { present } = useErrorDialog();
  const router = useRouter();
  const markdown = shareableMarkdown(note);
  const canShare = markdown != null;

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="chevron.backward"
          accessibilityLabel={t("note.back")}
          onPress={() => {
            router.back();
          }}
        />
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="square.and.arrow.up"
          accessibilityLabel={t("note.share")}
          disabled={!canShare}
          onPress={() => {
            if (!note || !markdown) {
              return;
            }

            void Share.share({
              message: formatShareNoteMessage(noteTitle(note), markdown, {
                header: t("note.shareHeader"),
                footer: t("note.shareFooter"),
              }),
            }).catch(() => {
              present({
                title: "note.shareFailedTitle",
                message: "note.shareFailed",
              });
            });
          }}
        />
      </Stack.Toolbar>
    </>
  );
}
