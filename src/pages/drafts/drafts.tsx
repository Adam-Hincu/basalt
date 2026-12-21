import { RecordButton } from "@/components/record-sheet/record-button";
import { recordButton } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useTabBarInset } from "@/navigation/sliding-tabs";
import { NotesList } from "@/pages/shared/notes-list";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import { Toolbar } from "@/pages/shared/toolbar";

export function DraftsPage() {
  const { t } = useTranslation();
  const { aboveSafeArea } = useTabBarInset();

  return (
    <>
      <Toolbar />
      <NotesList
        items={drafts}
        showDescription={false}
        detail="/drafts/[id]"
        bottomInset={aboveSafeArea + recordButton.size}
        empty={{
          title: t("drafts.empty.title"),
          description: t("drafts.empty.description"),
          systemImage: "square.dashed",
        }}
      />
      <RecordButton />
    </>
  );
}
