import {
    RecordingProvider,
    bootstrapNoteGeneration,
    bootstrapNoteRetention,
    bootstrapSettings,
} from "@/api";
import { ErrorDialogProvider } from "@/components/ui/error-dialog";
import { color, navigationTheme } from "@/constants/tokens";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useColorScheme } from "react-native";

SplashScreen.setOptions({
  fade: true,
});

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    const stopGeneration = bootstrapNoteGeneration();
    const stopRetention = bootstrapNoteRetention();
    const stopSettings = bootstrapSettings();
    return () => {
      stopGeneration();
      stopRetention();
      stopSettings();
    };
  }, []);

  return (
    <ThemeProvider value={navigationTheme(colorScheme)}>
      <RecordingProvider>
        <ErrorDialogProvider>
          <StatusBar style="auto" />
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: color.groupedBackground },
              headerTintColor: color.tint,
              headerTitleStyle: { color: color.label },
              headerLargeTitleStyle: { color: color.label },
            }}
          >
            <Stack.Screen
              name="index"
              options={{
                headerTransparent: true,
              }}
            />
            <Stack.Screen
              name="note/[id]"
              options={{
                headerTransparent: true,
                // iOS 26 defaults to fullscreen content-pop; keep classic edge
                // swipe so mid-screen scrubbing does not compete with go-back.
                fullScreenGestureEnabled: false,
              }}
            />
            <Stack.Screen
              name="settings/index"
              options={{
                headerTransparent: true,
              }}
            />
            <Stack.Screen
              name="settings/about"
              options={{
                headerTransparent: true,
              }}
            />
            <Stack.Screen
              name="settings/theme"
              options={{
                headerTransparent: true,
              }}
            />
            <Stack.Screen
              name="settings/language/[setting]"
              options={{
                headerTransparent: true,
              }}
            />
          </Stack>
        </ErrorDialogProvider>
      </RecordingProvider>
    </ThemeProvider>
  );
}
