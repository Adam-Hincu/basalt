import { TabStack } from "@/navigation/tab-stack";
import { useTranslation } from "@/i18n";

export default function SettingsLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("settings.title")} />;
}
