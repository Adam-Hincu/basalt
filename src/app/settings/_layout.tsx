import { color, stackScreenOptions } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Stack, useRouter } from "expo-router";

function settingsBackButton(label: string, onPress: () => void) {
  return (
    <Stack.Toolbar placement="left">
      <Stack.Toolbar.Button
        icon="chevron.backward"
        tintColor={color.label}
        onPress={onPress}
      >
        {label}
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  );
}

export const unstable_settings = {
  initialRouteName: "index",
};

/**
 * Settings stack — sibling of `(tabs)`, so the tab bar slides away
 * with one native root push. First-route screens have no system back button,
 * so each screen provides a left toolbar item that calls `router.back()`.
 *
 * @see https://reactnavigation.org/docs/hiding-tabbar-in-screens/
 */
export default function SettingsLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => router.back();
  const settingsBack = t("settings.title");
  const languageBack = t("settings.language.title");

  return (
    <Stack
      screenOptions={{
        ...stackScreenOptions,
        headerLargeTitleEnabled: false,
        headerBackVisible: false,
        animation: "ios_from_right",
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: t("settings.title"),
          headerLargeTitleEnabled: true,
        }}
      >
        {settingsBackButton(t("actions.back"), goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="custom-rules"
        options={{ title: t("settings.customRules.title") }}
      >
        {settingsBackButton(settingsBack, goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="account"
        options={{ title: t("settings.account.title") }}
      >
        {settingsBackButton(settingsBack, goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="language/index"
        options={{ title: t("settings.language.title") }}
      >
        {settingsBackButton(settingsBack, goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="language/app"
        options={{ title: t("settings.language.app") }}
      >
        {settingsBackButton(languageBack, goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="language/ai-overview"
        options={{ title: t("settings.language.aiOverview") }}
      >
        {settingsBackButton(languageBack, goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="theme"
        options={{ title: t("settings.theme.title") }}
      >
        {settingsBackButton(settingsBack, goBack)}
      </Stack.Screen>
      <Stack.Screen
        name="about"
        options={{ title: t("settings.about.title") }}
      >
        {settingsBackButton(settingsBack, goBack)}
      </Stack.Screen>
    </Stack>
  );
}
