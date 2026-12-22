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
  initialRouteName: "(drawer)",
};

/**
 * `(drawer)` holds the sidebar with the notes and drafts lists. Settings, note
 * details, and dev tools are pushed on this stack, so they cover the sidebar
 * and a swipe from the edge goes back instead of opening it.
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
          name="(drawer)"
          options={{ animation: "none", gestureEnabled: false }}
        />
        <Stack.Screen
          name="settings"
          options={{ animation: "ios_from_right" }}
        />
        <Stack.Screen
          name="note"
          options={{ animation: "ios_from_right" }}
        />
        <Stack.Screen
          name="dev-tools"
          options={{ animation: "ios_from_right" }}
        />
        {/* No swipe back: a swipe from the edge opens its sidebar. */}
        <Stack.Screen
          name="playground"
          options={{ animation: "ios_from_right", gestureEnabled: false }}
        />
      </Stack>
    </ThemeProvider>
  );
}
