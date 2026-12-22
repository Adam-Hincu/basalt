import { useTranslation } from "@/i18n";
import { NotesList } from "@/pages/shared/notes-list";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import { RecordToolbar, Toolbar } from "@/pages/shared/toolbar";
import * as SplashScreen from "expo-splash-screen";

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
      <RecordToolbar />
    </>
  );
}
