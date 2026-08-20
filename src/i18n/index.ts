import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import {
  DEFAULT_LOCALE,
  NAMESPACES,
  SUPPORTED_LOCALES,
  defaultNS,
  type Namespace,
  type SupportedLocale,
} from "./config";
import { resources } from "./resources";
import { isSupportedLocale, resolveLocale } from "./resolve-locale";

import "./types";

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveLocale(),
  fallbackLng: DEFAULT_LOCALE,
  defaultNS,
  ns: [...NAMESPACES],
  supportedLngs: [...SUPPORTED_LOCALES],
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
});

export { i18n };
export { Trans, useTranslation } from "react-i18next";
export {
  formatCurrency,
  formatDate,
  formatNumber,
  formatRelativeTime,
  getLocaleTag,
} from "./format";
export {
  DEFAULT_LOCALE,
  NAMESPACES,
  SUPPORTED_LOCALES,
  defaultNS,
  isSupportedLocale,
  resolveLocale,
  type Namespace,
  type SupportedLocale,
};
