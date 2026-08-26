import {
  isLocaleSettingKey,
  locales,
  useSettings,
} from "@/api/settings";
import { hostStyle, stackTitle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  localeNameKeys,
  localeSettingTitleKeys,
  setLocaleSetting,
} from "@/pages/settings/components/language";
import { Form, Host, Section } from "@expo/ui/swift-ui";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect } from "react";
import { useColorScheme, View } from "react-native";
import { SettingsOptionRow } from "./components/option-row";

function firstParam(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

/** Language picker for App Language or AI Language. */
export function Language() {
  useColorScheme();
  const { t } = useTranslation();
  const router = useRouter();
  const { setting: rawSetting } = useLocalSearchParams<{ setting: string }>();
  const settingParam = firstParam(rawSetting);
  const setting = isLocaleSettingKey(settingParam) ? settingParam : undefined;
  const settings = useSettings();

  useEffect(() => {
    if (!setting) {
      router.back();
    }
  }, [setting, router]);

  if (!setting) {
    return null;
  }

  const selection = settings[setting];

  return (
    <>
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <Form>
            <Section>
              {locales.map((option) => (
                <SettingsOptionRow
                  key={option}
                  title={t(localeNameKeys[option])}
                  selected={selection === option}
                  onPress={() => {
                    setLocaleSetting(setting, option);
                  }}
                />
              ))}
            </Section>
          </Form>
        </Host>
      </View>
      <Stack.Title style={stackTitle.style}>
        {t(localeSettingTitleKeys[setting])}
      </Stack.Title>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="chevron.backward"
          accessibilityLabel={t("note.back")}
          onPress={() => {
            router.back();
          }}
        />
      </Stack.Toolbar>
    </>
  );
}
