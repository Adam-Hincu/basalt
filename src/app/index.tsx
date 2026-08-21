import { color, fg, fontStyle, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Form, Host, Section, Text } from "@expo/ui/swift-ui";
import { Stack, useRouter } from "expo-router";

export default function Index() {
  const { t } = useTranslation();
  const router = useRouter();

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
          <Section>
            <Button
              label={t("home.markdown")}
              systemImage="doc.richtext"
              onPress={() => router.push("/markdown")}
            />
            <Button
              label={t("home.openFile")}
              systemImage="folder"
              onPress={() => router.push("/open")}
            />
            <Button
              label={t("home.record")}
              systemImage="mic"
              onPress={() => router.push("/record")}
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}
