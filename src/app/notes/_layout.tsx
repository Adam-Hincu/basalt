import { TabStack } from "@/navigation/tab-stack";
import { useTranslation } from "@/i18n";

export default function NotesLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("notes.title")} />;
}
