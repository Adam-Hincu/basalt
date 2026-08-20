import i18n from "i18next";
import { getLocales } from "expo-localization";

import { DEFAULT_LOCALE } from "./config";

export function getLocaleTag(): string {
  const activeLanguage = i18n.language || DEFAULT_LOCALE;
  const matchingLocale = getLocales().find(
    (locale) => locale.languageCode === activeLanguage,
  );

  return matchingLocale?.languageTag ?? `${activeLanguage}-US`;
}

export function formatNumber(
  value: number,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(getLocaleTag(), options).format(value);
}

export function formatCurrency(
  value: number,
  currency: string,
  options?: Omit<Intl.NumberFormatOptions, "style" | "currency">,
): string {
  return new Intl.NumberFormat(getLocaleTag(), {
    style: "currency",
    currency,
    ...options,
  }).format(value);
}

export function formatDate(
  value: Date | number,
  options?: Intl.DateTimeFormatOptions,
): string {
  return new Intl.DateTimeFormat(getLocaleTag(), options).format(value);
}

export function formatRelativeTime(
  value: number,
  unit: Intl.RelativeTimeFormatUnit,
  options?: Intl.RelativeTimeFormatOptions,
): string {
  return new Intl.RelativeTimeFormat(getLocaleTag(), options).format(
    value,
    unit,
  );
}
