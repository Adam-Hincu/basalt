import { useTranslation } from "@/i18n";
import { TabStack } from "@/navigation/tab-stack";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function NotesLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("notes.title")} detail="note/[id]" />;
}
