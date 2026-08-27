import { useTranslation } from "@/i18n";
import { NotesList } from "@/pages/shared/notes-list";
import placeholderItems from "@/pages/shared/place-holder-item-data.json";
import { Toolbar } from "@/pages/shared/toolbar";

export function DraftsPage() {
  const { t } = useTranslation();

  return (
    <>
      <Toolbar />
      <NotesList
        items={placeholderItems}
        empty={{
          title: t("drafts.empty.title"),
          description: t("drafts.empty.description"),
          systemImage: "square.and.pencil",
        }}
      />
    </>
  );
}
