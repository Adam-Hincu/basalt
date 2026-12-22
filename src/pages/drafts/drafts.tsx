import { useTranslation } from "@/i18n";
import { NotesList } from "@/pages/shared/notes-list";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import { RecordToolbar, Toolbar } from "@/pages/shared/toolbar";

export function DraftsPage() {
  const { t } = useTranslation();

  return (
    <>
      <Toolbar />
      <NotesList
        items={drafts}
        showDescription={false}
        empty={{
          title: t("drafts.empty.title"),
          description: t("drafts.empty.description"),
          systemImage: "square.dashed",
        }}
      />
      <RecordToolbar />
    </>
  );
}
