import {
  setThemePreference,
  themeLabelKeys,
  themePreferences,
} from "@/pages/settings/components/theme-row";
import { hostStyle, stackTitle } from "@/constants/tokens";
import { useSetting } from "@/api/settings";
import { useTranslation } from "@/i18n";
import { Form, Host, Section, Text } from "@expo/ui/swift-ui";
import { Stack, useRouter } from "expo-router";
import { useColorScheme, View } from "react-native";
import { SettingsOptionRow } from "./components/option-row";

/** Theme preference screen — conjoined system, light, and dark options. */
export function Theme() {
  useColorScheme();
  const { t } = useTranslation();
  const router = useRouter();
  const theme = useSetting("theme");

  return (
    <>
      <View collapsable={false} style={hostStyle.screen}>
        <Host style={hostStyle.screen} useViewportSizeMeasurement>
          <Form>
            <Section
              footer={<Text>{t("settings.themeFooter")}</Text>}
            >
              {themePreferences.map((option) => (
                <SettingsOptionRow
                  key={option}
                  title={t(themeLabelKeys[option])}
                  selected={theme === option}
                  onPress={() => {
                    setThemePreference(option);
                  }}
                />
              ))}
            </Section>
          </Form>
        </Host>
      </View>
      <Stack.Title style={stackTitle.style}>{t("settings.theme")}</Stack.Title>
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
