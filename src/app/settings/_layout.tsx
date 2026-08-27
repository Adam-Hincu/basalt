import { useTranslation } from "@/i18n";
import { TabStack } from "@/navigation/tab-stack";
import { Stack } from "expo-router";

export const unstable_settings = {
  initialRouteName: "index",
};

export default function SettingsLayout() {
  const { t } = useTranslation();

  return (
    <TabStack title={t("settings.title")}>
      <Stack.Screen name="index" options={{ title: t("settings.title") }} />
      <Stack.Screen
        name="language"
        options={{
          title: t("settings.language.title"),
          headerLargeTitleEnabled: false,
          headerBackButtonDisplayMode: "minimal",
        }}
      />
      <Stack.Screen
        name="theme"
        options={{
          title: t("settings.theme.title"),
          headerLargeTitleEnabled: false,
          headerBackButtonDisplayMode: "minimal",
        }}
      />
      <Stack.Screen
        name="about"
        options={{
          title: t("settings.about.title"),
          headerLargeTitleEnabled: false,
          headerBackButtonDisplayMode: "minimal",
        }}
      />
    </TabStack>
  );
}
