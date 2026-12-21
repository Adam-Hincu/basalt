import { RecordButton } from "@/components/record-sheet/record-button";
import { recordButton } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { NotesList } from "@/pages/shared/notes-list";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import { Toolbar } from "@/pages/shared/toolbar";
import * as SplashScreen from "expo-splash-screen";

export function NotesPage() {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();

  return (
    <>
      <Toolbar />
      <NotesList
        items={notes}
        bottomInset={aboveSafeArea + recordButton.size}
        empty={{
          title: t("notes.empty.title"),
          description: t("notes.empty.description"),
          systemImage: "note.text",
        }}
        onAppear={() => SplashScreen.hide()}
      />
      <RecordButton />
    </>
  );
}
