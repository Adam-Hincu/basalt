import {
  setSetting,
  useSetting,
  type LocaleSettingKey,
  type LocaleTag,
} from "@/api/settings";
import { useTranslation, type TxKey } from "@/i18n";
import { useRouter } from "expo-router";
import type { ComponentProps } from "react";
import { SettingsRow } from "./row";

export const localeNameKeys = {
  en: "settings.languageNames.en",
  ja: "settings.languageNames.ja",
  de: "settings.languageNames.de",
  fr: "settings.languageNames.fr",
  ko: "settings.languageNames.ko",
  "zh-Hans": "settings.languageNames.zh-Hans",
  "zh-Hant": "settings.languageNames.zh-Hant",
  "pt-BR": "settings.languageNames.pt-BR",
  "es-MX": "settings.languageNames.es-MX",
  "es-ES": "settings.languageNames.es-ES",
  it: "settings.languageNames.it",
  nl: "settings.languageNames.nl",
} as const satisfies Record<LocaleTag, TxKey>;

export const localeSettingTitleKeys = {
  appLanguage: "settings.appLanguage",
  aiLanguage: "settings.aiLanguage",
} as const satisfies Record<LocaleSettingKey, TxKey>;

const languageIcons = {
  appLanguage: "globe",
  aiLanguage: "sparkles",
} as const satisfies Record<
  LocaleSettingKey,
  NonNullable<ComponentProps<typeof SettingsRow>["systemImage"]>
>;

export type LanguageRowProps = {
  label: string;
  setting: LocaleSettingKey;
};

/** Settings row bound to a persisted UserDefaults language setting. */
export function LanguageRow({ label, setting }: LanguageRowProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const selection = useSetting(setting);

  return (
    <SettingsRow
      title={label}
      systemImage={languageIcons[setting]}
      value={t(localeNameKeys[selection])}
      disclosure
      onPress={() => {
        router.push({
          pathname: "/settings/language/[setting]",
          params: { setting },
        });
      }}
    />
  );
}

export function setLocaleSetting(
  setting: LocaleSettingKey,
  value: LocaleTag,
): void {
  setSetting(setting, value);
}
