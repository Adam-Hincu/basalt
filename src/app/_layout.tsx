import "@/appearance";
import "@/api/basalt-api";
import "@/i18n";
import { setUpRecording } from "@/api/record";
import { openItem, saveRecording } from "@/library";
import { startSession } from "@/session";
import { color, navigationTheme } from "@/constants/tokens";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true });
setUpRecording({ save: saveRecording, open: openItem });
startSession();

export const unstable_settings = {
  initialRouteName: "(drawer)",
};

/**
 * `(drawer)` holds the sidebar and the note or recording picked in it. Settings
 * and dev tools are sheets over it, all the way to the top.
 */
export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={navigationTheme(colorScheme ?? "light")}>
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
          options={{ presentation: "modal" }}
        />
        <Stack.Screen
          name="dev-tools"
          options={{ presentation: "modal" }}
        />
      </Stack>
    </ThemeProvider>
  );
}
