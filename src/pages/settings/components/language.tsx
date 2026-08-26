import { brandTint, fg } from "@/constants/tokens";
import {
  isLocaleTag,
  locales,
  setSetting,
  useSetting,
  type LocaleSettingKey,
  type LocaleTag,
} from "@/api/settings";
import { useTranslation, type TxKey } from "@/i18n";
import { Group, Picker, Text } from "@expo/ui/swift-ui";
import { pickerStyle, tag } from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { SettingsLabel } from "./label";

const localeNameKeys = {
  en: "settings.languageNames.en",
} as const satisfies Record<LocaleTag, TxKey>;

const languageIcons = {
  appLanguage: "globe",
  aiLanguage: "sparkles",
} as const satisfies Record<
  LocaleSettingKey,
  NonNullable<ComponentProps<typeof SettingsLabel>["systemImage"]>
>;

export type LanguagePickerProps = {
  label: string;
  setting: LocaleSettingKey;
};

/** Menu picker bound to a persisted UserDefaults language setting. */
export function LanguagePicker({ label, setting }: LanguagePickerProps) {
  const { t } = useTranslation();
  const selection = useSetting(setting);

  return (
    <Picker
      label={
        <Group modifiers={[fg.primary]}>
          <SettingsLabel
            title={label}
            systemImage={languageIcons[setting]}
          />
        </Group>
      }
      selection={selection}
      onSelectionChange={(next) => {
        if (isLocaleTag(next)) {
          setSetting(setting, next);
        }
      }}
      modifiers={[pickerStyle("menu"), brandTint]}
    >
      {locales.map((locale) => (
        <Text key={locale} modifiers={[tag(locale)]}>
          {t(localeNameKeys[locale])}
        </Text>
      ))}
    </Picker>
  );
}
