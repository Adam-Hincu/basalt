import { TabStack } from "@/navigation/tab-stack";
import { useTranslation } from "@/i18n";

export default function DraftsLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("drafts.title")} />;
}
