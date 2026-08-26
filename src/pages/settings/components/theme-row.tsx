import {
  setSetting,
  themePreferences,
  useSetting,
  type ThemePreference,
} from "@/api/settings";
import { useTranslation, type TxKey } from "@/i18n";
import { useRouter } from "expo-router";
import { SettingsRow } from "./row";

const themeLabelKeys = {
  system: "settings.themeOptions.system",
  light: "settings.themeOptions.light",
  dark: "settings.themeOptions.dark",
} as const satisfies Record<ThemePreference, TxKey>;

/** Theme row with the current preference as a trailing preview. */
export function ThemeRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useSetting("theme");

  return (
    <SettingsRow
      title={t("settings.theme")}
      systemImage="circle.lefthalf.filled"
      value={t(themeLabelKeys[theme])}
      disclosure
      onPress={() => {
        router.push("/settings/theme");
      }}
    />
  );
}

export { themeLabelKeys, themePreferences };

export function setThemePreference(theme: ThemePreference): void {
  setSetting("theme", theme);
}
