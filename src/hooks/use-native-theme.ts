import { colors } from "@/constants/tokens";
import { useColorScheme } from "react-native";

export type ColorScheme = "light" | "dark";

/**
 * Subscribes to the system appearance and exposes native color tokens.
 * Call in any screen that reads `Color.ios.*` so React Compiler re-renders on theme change.
 */
export function useNativeTheme() {
  const colorScheme = useColorScheme();

  return {
    colorScheme: (colorScheme ?? "light") as ColorScheme,
    isDark: colorScheme === "dark",
    colors,
  };
}
