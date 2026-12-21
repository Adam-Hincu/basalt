import { useTranslation } from "@/i18n";
import { TabStack } from "@/navigation/tab-stack";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function DraftsLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("drafts.title")} detail="[id]" />;
}
