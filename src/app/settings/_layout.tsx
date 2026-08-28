import { stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Stack } from "expo-router";

/**
 * Settings detail stack — sibling of `(tabs)` so the tab dock slides away
 * with one native root push.
 *
 * @see https://reactnavigation.org/docs/hiding-tabbar-in-screens/
 */
export default function SettingsLayout() {
  const { t } = useTranslation();

  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: false,
        headerBackButtonDisplayMode: "minimal",
        animation: "ios_from_right",
      }}
    >
      <Stack.Screen
        name="account"
        options={{ title: t("settings.account.title") }}
      />
      <Stack.Screen
        name="language"
        options={{ title: t("settings.language.title") }}
      />
      <Stack.Screen
        name="theme"
        options={{ title: t("settings.theme.title") }}
      />
      <Stack.Screen
        name="about"
        options={{ title: t("settings.about.title") }}
      />
    </Stack>
  );
}
