import { color, fg, fontStyle, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Form, Host, Section, Text } from "@expo/ui/swift-ui";
import { Stack } from "expo-router";

export default function Index() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Screen
        options={{
          title: t("home.title"),
          headerLargeTitle: true,
        }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <Form>
          <Section>
            <Text modifiers={[fontStyle("title")]}>{t("home.welcome")}</Text>
            <Text modifiers={[fontStyle("body"), fg.secondary]}>
              {t("home.subtitle")}
            </Text>
          </Section>
        </Form>
      </Host>
    </>
  );
}
