import { useTranslation } from "@/i18n";
import { TabStack } from "@/navigation/tab-stack";

export const unstable_settings = {
  initialRouteName: "index",
};

/** Settings tab root — detail screens live in `app/settings/` (root stack). */
export default function SettingsTabLayout() {
  const { t } = useTranslation();
  return <TabStack title={t("settings.title")} />;
}
