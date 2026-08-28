import { useTranslation } from "@/i18n";
import { TabStack } from "@/navigation/tab-stack";

export default function NotesLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("notes.title")} />;
}
