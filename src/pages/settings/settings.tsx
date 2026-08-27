import { color, fg, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Form, Host, HStack, Section, Spacer, Text } from "@expo/ui/swift-ui";
import Constants from "expo-constants";

export function SettingsPage() {
  const { t } = useTranslation();
  const version = Constants.expoConfig?.version ?? "";

  return (
    <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
      <Form>
        <Section title={t("settings.about.title")}>
          <HStack>
            <Text>{t("settings.about.version")}</Text>
            <Spacer />
            <Text modifiers={[fg.secondary]}>{version}</Text>
          </HStack>
        </Section>
      </Form>
    </Host>
  );
}
