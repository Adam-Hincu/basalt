import "@/i18n";
import { color, navigationTheme } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ThemeProvider } from "expo-router";
import { NativeTabs } from "expo-router/unstable-native-tabs";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

export const unstable_settings = {
  initialRouteName: "notes",
};

function composeNote() {}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const { t } = useTranslation();

  return (
    <ThemeProvider value={navigationTheme(colorScheme)}>
      <StatusBar style="auto" />
      <NativeTabs tintColor={color.tint} minimizeBehavior="onScrollDown">
        <NativeTabs.Trigger name="drafts">
          <NativeTabs.Trigger.Label>{t("tabs.drafts")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="square.and.pencil" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="notes">
          <NativeTabs.Trigger.Label>{t("tabs.notes")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="note.text" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Label>
            {t("tabs.settings")}
          </NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon
            sf={{ default: "gearshape", selected: "gearshape.fill" }}
          />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger
          name="compose"
          role="search"
          disabled
          accessibilityLabel={t("compose.title")}
          listeners={{
            tabPress: composeNote,
          }}
        >
          <NativeTabs.Trigger.Icon sf="plus" />
          <NativeTabs.Trigger.Label hidden />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
