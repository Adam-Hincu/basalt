import { useTranslation } from "@/i18n";
import { ListStack } from "@/navigation/list-stack";

export default function NotesLayout() {
  const { t } = useTranslation();
  return <ListStack title={t("notes.title")} />;
}
