export {
  defaultLocale,
  isLocaleTag,
  locales,
  settingDefaults,
  settingKeys,
} from "./schema";
export type {
  AppSettings,
  LocaleSettingKey,
  LocaleTag,
  SettingKey,
} from "./schema";
export {
  bootstrapSettings,
  getSetting,
  getSettings,
  setSetting,
  subscribeSettings,
  useSetting,
  useSettings,
} from "./store";
