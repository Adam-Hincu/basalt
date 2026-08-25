import { useTranslation } from "@/i18n";
import { Stack, useRouter } from "expo-router";
import { Share } from "react-native";
import { noteTitle, type Note } from "../types";

export type NoteToolbarProps = {
  note?: Note;
};

export function NoteToolbar({ note }: NoteToolbarProps) {
  const { t } = useTranslation();
  const router = useRouter();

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
          disabled={!note}
          onPress={() => {
            if (!note) {
              return;
            }

            void Share.share({
              message: [noteTitle(note), note.markdown]
                .filter(Boolean)
                .join("\n\n"),
            });
          }}
        />
      </Stack.Toolbar>
    </>
  );
}
