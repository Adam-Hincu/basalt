import { getLocales } from "expo-localization";

import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  type SupportedLocale,
} from "./config";

const supportedLocales = new Set<string>(SUPPORTED_LOCALES);

export function isSupportedLocale(value: string): value is SupportedLocale {
  return supportedLocales.has(value);
}

function resolveChineseLocale(locale: {
  languageScriptCode?: string | null;
  regionCode?: string | null;
}): SupportedLocale | null {
  if (locale.languageScriptCode === "Hans") {
    return isSupportedLocale("zh-Hans") ? "zh-Hans" : null;
  }

  if (locale.languageScriptCode === "Hant") {
    return isSupportedLocale("zh-Hant") ? "zh-Hant" : null;
  }

  if (locale.regionCode === "CN") {
    return isSupportedLocale("zh-Hans") ? "zh-Hans" : null;
  }

  if (locale.regionCode && ["TW", "HK", "MO"].includes(locale.regionCode)) {
    return isSupportedLocale("zh-Hant") ? "zh-Hant" : null;
  }

  return isSupportedLocale("zh-Hans") ? "zh-Hans" : null;
}

function resolvePortugueseLocale(): SupportedLocale | null {
  return isSupportedLocale("pt-BR") ? "pt-BR" : null;
}

export function resolveLocale(): SupportedLocale {
  for (const locale of getLocales()) {
    const languageTag = locale.languageTag?.replaceAll("_", "-");

    if (languageTag && isSupportedLocale(languageTag)) {
      return languageTag;
    }

    if (locale.languageCode === "zh") {
      const chineseLocale = resolveChineseLocale(locale);

      if (chineseLocale) {
        return chineseLocale;
      }
    }

    if (locale.languageCode === "pt") {
      const portugueseLocale = resolvePortugueseLocale();

      if (portugueseLocale) {
        return portugueseLocale;
      }
    }

    const languageCode = locale.languageCode;

    if (languageCode && isSupportedLocale(languageCode)) {
      return languageCode;
    }
  }

  return DEFAULT_LOCALE;
}
