import { useTranslation } from "@/i18n";
import { NotesList, noteActions, useNoteItems } from "@/pages/shared/notes-list";
import { Toolbar } from "@/pages/shared/toolbar";
import * as SplashScreen from "expo-splash-screen";

const actions = noteActions("notes");

export function NotesPage() {
  const { t } = useTranslation();
  const items = useNoteItems("notes");

  return (
    <>
      <Toolbar />
      <NotesList
        items={items}
        {...actions}
        empty={{
          title: t("notes.empty.title"),
          description: t("notes.empty.description"),
          systemImage: "note.text",
        }}
        onAppear={() => SplashScreen.hide()}
      />
    </>
  );
}
