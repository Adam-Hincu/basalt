/**
 * In-app settings schema.
 *
 * Apple: persist simple types (strings, numbers, bools) in UserDefaults, and
 * register a complete defaults dictionary at launch so reads never see `nil`.
 * Keys follow Apple’s examples (`ShowLineNumbers`, `TitleString`).
 *
 * To add a setting: extend `AppSettings`, `settingKeys`, `settingDefaults`,
 * and the parser map in `store.ts`. Prefer a BCP-47 tag for languages so a
 * later locale is one catalog + one `locales` entry.
 */

export const locales = ["en"] as const;

export type LocaleTag = (typeof locales)[number];

export const defaultLocale: LocaleTag = "en";

export const themePreferences = ["system", "light", "dark"] as const;

export type ThemePreference = (typeof themePreferences)[number];

export const settingKeys = {
  appLanguage: "AppLanguage",
  aiLanguage: "AiLanguage",
  theme: "Theme",
} as const;

export type SettingKey = keyof typeof settingKeys;

export type AppSettings = {
  appLanguage: LocaleTag;
  aiLanguage: LocaleTag;
  theme: ThemePreference;
};

export type LocaleSettingKey = {
  [K in SettingKey]: AppSettings[K] extends LocaleTag ? K : never;
}[SettingKey];

/** Registration-domain defaults. Not written to disk until the user sets a value. */
export const settingDefaults: AppSettings = {
  appLanguage: defaultLocale,
  aiLanguage: defaultLocale,
  theme: "system",
};

export function isLocaleTag(value: unknown): value is LocaleTag {
  return (
    typeof value === "string" &&
    (locales as readonly string[]).includes(value)
  );
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return (
    typeof value === "string" &&
    (themePreferences as readonly string[]).includes(value)
  );
}
