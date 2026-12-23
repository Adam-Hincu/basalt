import { SheetStatusBar } from "@/components/ui/sheet-status-bar";
import { color, stackScreenOptions } from "@/constants/tokens";
import { sheetCloseButton } from "@/navigation/sheet-close-button";
import { useTranslation } from "@/i18n";
import { Stack, useRouter } from "expo-router";

function backButton(label: string, onPress: () => void) {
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

/**
 * Settings, in a full-height sheet over the sidebar. The first screen closes the
 * sheet; the ones pushed inside it go back.
 */
export default function SettingsLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const goBack = () => router.back();
  const settingsBack = t("settings.title");
  const languageBack = t("settings.language.title");

  return (
    <>
      <SheetStatusBar />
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
          {sheetCloseButton(t("actions.close"), goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="custom-rules"
          options={{ title: t("settings.customRules.title") }}
        >
          {backButton(settingsBack, goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="account"
          options={{ title: t("settings.account.title") }}
        >
          {backButton(settingsBack, goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="language/index"
          options={{ title: t("settings.language.title") }}
        >
          {backButton(settingsBack, goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="language/app"
          options={{ title: t("settings.language.app") }}
        >
          {backButton(languageBack, goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="language/ai-overview"
          options={{ title: t("settings.language.aiOverview") }}
        >
          {backButton(languageBack, goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="theme"
          options={{ title: t("settings.theme.title") }}
        >
          {backButton(settingsBack, goBack)}
        </Stack.Screen>
        <Stack.Screen
          name="about"
          options={{ title: t("settings.about.title") }}
        >
          {backButton(settingsBack, goBack)}
        </Stack.Screen>
      </Stack>
    </>
  );
}
