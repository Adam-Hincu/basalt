import { getLocales } from "expo-localization";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import en from "./locales/en/common.json";

export const supportedLocales = ["en"] as const;
export type SupportedLocale = (typeof supportedLocales)[number];

const resources = {
  en: { common: en },
} as const;

const deviceLanguage = getLocales()[0].languageCode ?? "en";

void i18n.use(initReactI18next).init({
  resources,
  lng: deviceLanguage,
  fallbackLng: "en",
  supportedLngs: [...supportedLocales],
  nonExplicitSupportedLngs: true,
  ns: ["common"],
  defaultNS: "common",
  interpolation: {
    escapeValue: false,
  },
  react: {
    useSuspense: false,
  },
});

export { useTranslation } from "react-i18next";
export default i18n;
