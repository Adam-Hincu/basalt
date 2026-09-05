import { listNotes } from "@/api/library";
import { useTranslation } from "@/i18n";
import { noteListItemsFromIndex, NotesList } from "@/pages/shared/notes-list";
import { Toolbar } from "@/pages/shared/toolbar";
import * as SplashScreen from "expo-splash-screen";

const notes = noteListItemsFromIndex(listNotes());

export function NotesPage() {
  const { t } = useTranslation();

  return (
    <>
      <Toolbar />
      <NotesList
        items={notes}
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
