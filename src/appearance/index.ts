import { File, Paths } from "expo-file-system";
import { Appearance } from "react-native";

export const appearancePreferences = ["light", "dark", "system"] as const;

export type AppearancePreference = (typeof appearancePreferences)[number];

const file = new File(Paths.document, "appearance.txt");

function isAppearancePreference(value: unknown): value is AppearancePreference {
  return (
    typeof value === "string" &&
    appearancePreferences.includes(value as AppearancePreference)
  );
}

function apply(preference: AppearancePreference) {
  Appearance.setColorScheme(
    preference === "system" ? "unspecified" : preference,
  );
}

function load(): AppearancePreference {
  try {
    if (!file.exists) {
      return "system";
    }
    const value = file.textSync().trim();
    if (isAppearancePreference(value)) {
      return value;
    }
  } catch {
    // Keep System if the stored value cannot be read.
  }
  return "system";
}

function save(preference: AppearancePreference) {
  try {
    if (!file.exists) {
      file.create();
    }
    file.writeSync(preference);
  } catch {
    // Selection still applies for this session if persist fails.
  }
}

let preference = load();
apply(preference);

export function getAppearancePreference(): AppearancePreference {
  return preference;
}

export function setAppearancePreference(next: AppearancePreference) {
  preference = next;
  apply(next);
  save(next);
}
