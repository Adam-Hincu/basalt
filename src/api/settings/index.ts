export {
    defaultLocale,
    isLocaleTag,
    isThemePreference,
    locales,
    settingDefaults,
    settingKeys,
    themePreferences,
} from "./schema";
export type {
    AppSettings,
    LocaleSettingKey,
    LocaleTag,
    SettingKey,
    ThemePreference,
} from "./schema";
export { applyTheme } from "./theme";
export {
    bootstrapSettings,
    getSetting,
    getSettings,
    setSetting,
    subscribeSettings,
    useSetting,
    useSettings
} from "./store";

