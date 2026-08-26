import { useTranslation } from "@/i18n";
import { useRouter } from "expo-router";
import { SettingsRow } from "./row";

/** About row. Pushes the About page. */
export function AboutRow() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <SettingsRow
      title={t("settings.about")}
      systemImage="info.circle"
      disclosure
      onPress={() => {
        router.push("/settings/about");
      }}
    />
  );
}
