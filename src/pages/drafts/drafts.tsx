import { useTranslation } from "@/i18n";
import { NotesList, noteActions, useNoteItems } from "@/pages/shared/notes-list";
import { Toolbar } from "@/pages/shared/toolbar";

const actions = noteActions("drafts");

export function DraftsPage() {
  const { t } = useTranslation();
  const items = useNoteItems("drafts");

  return (
    <>
      <Toolbar />
      <NotesList
        items={items}
        {...actions}
        showDescription={false}
        empty={{
          title: t("drafts.empty.title"),
          description: t("drafts.empty.description"),
          systemImage: "square.dashed",
        }}
      />
    </>
  );
}
