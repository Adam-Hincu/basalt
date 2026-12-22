import { useTranslation } from "@/i18n";
import { NotesList } from "@/pages/shared/notes-list";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";

import { PlaygroundToolbar } from "./playground-toolbar";

export function PlaygroundNotes() {
  const { t } = useTranslation();

  return (
    <>
      <PlaygroundToolbar />
      <NotesList
        items={notes}
        empty={{ title: t("notes.empty.title"), systemImage: "note.text" }}
      />
    </>
  );
}

export function PlaygroundDrafts() {
  const { t } = useTranslation();

  return (
    <>
      <PlaygroundToolbar />
      <NotesList
        items={drafts}
        showDescription={false}
        empty={{ title: t("drafts.empty.title"), systemImage: "square.dashed" }}
      />
    </>
  );
}
