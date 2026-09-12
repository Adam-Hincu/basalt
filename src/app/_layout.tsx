import { bootstrap } from "@/api/jobs";
import "@/appearance";
import { color, navigationTheme } from "@/constants/tokens";
import "@/i18n";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

bootstrap();
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true });

export const unstable_settings = {
  initialRouteName: "(tabs)",
};

/**
 * Settings details live at `app/settings/`, note details at `app/note/`, and
 * dev tools at `app/dev-tools/`
 * so a root push slides the tab dock away — NativeTabs `hidden` uses
 * `setTabBarHidden:animated:NO`.
 *
 * @see https://reactnavigation.org/docs/hiding-tabbar-in-screens/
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
          name="note"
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
