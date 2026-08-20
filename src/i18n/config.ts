export const DEFAULT_LOCALE = "en" as const;

export const SUPPORTED_LOCALES = [
  "en",
  "ja",
  "de",
  "fr",
  "ko",
  "zh-Hans",
  "zh-Hant",
  "pt-BR",
  "es",
  "it",
  "ru",
  "nl",
  "tr",
  "hi",
  "id",
  "vi",
  "pl",
  "th",
  "sv",
] as const;

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const defaultNS = "common" as const;

export const NAMESPACES = [defaultNS] as const;

export type Namespace = (typeof NAMESPACES)[number];
