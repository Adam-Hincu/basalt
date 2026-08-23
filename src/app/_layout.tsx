import { RecordingProvider } from "@/api";
import { color, navigationTheme } from "@/constants/tokens";
import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useColorScheme } from "react-native";

SplashScreen.setOptions({
  fade: true,
});

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={navigationTheme(colorScheme)}>
      <RecordingProvider>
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
        </Stack>
      </RecordingProvider>
    </ThemeProvider>
  );
}
