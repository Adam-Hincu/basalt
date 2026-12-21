import "@/appearance";
import "@/api/basalt-api";
import "@/i18n";
import { color, navigationTheme } from "@/constants/tokens";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true });

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

/**
 * Settings live at `app/settings/` and dev tools at `app/dev-tools/`, so a
 * root push slides the tab bar away with the screen. Notes and drafts open
 * inside their own tab instead, where the bar stays.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={navigationTheme(colorScheme)}>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: color.groupedBackground },
        }}
      >
        <Stack.Screen
          name="(tabs)"
          options={{ animation: "none", gestureEnabled: false }}
        />
        <Stack.Screen
          name="settings"
          options={{ animation: "ios_from_right" }}
        />
        <Stack.Screen
          name="dev-tools"
          options={{ animation: "ios_from_right" }}
        />
      </Stack>
    </ThemeProvider>
  );
}
