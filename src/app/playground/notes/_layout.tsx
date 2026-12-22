import { useTranslation } from "@/i18n";
import { ListStack } from "@/navigation/list-stack";

export default function PlaygroundNotesLayout() {
  const { t } = useTranslation();
  return <ListStack title={t("notes.title")} />;
}
