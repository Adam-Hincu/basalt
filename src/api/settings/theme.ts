import { Appearance } from "react-native";

import type { ThemePreference } from "./schema";

/** Apply a persisted theme preference to the native color scheme. */
export function applyTheme(preference: ThemePreference): void {
  Appearance.setColorScheme(
    preference === "system" ? "unspecified" : preference,
  );
}
