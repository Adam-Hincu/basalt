import { listDrafts } from "@/api/library";
import { useTranslation } from "@/i18n";
import { noteListItemsFromIndex, NotesList } from "@/pages/shared/notes-list";
import { Toolbar } from "@/pages/shared/toolbar";

const drafts = noteListItemsFromIndex(listDrafts());

export function DraftsPage() {
  const { t } = useTranslation();

  return (
    <>
      <Toolbar />
      <NotesList
        items={drafts}
        empty={{
          title: t("drafts.empty.title"),
          description: t("drafts.empty.description"),
          systemImage: "square.dashed",
        }}
      />
    </>
  );
}
