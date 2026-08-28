import { FormRow } from "@/components/ui/form-row";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Form, Host, Image, Section, Text } from "@expo/ui/swift-ui";
import { Stack, useRouter, type Href } from "expo-router";

function LanguageLink({
  title,
  value,
  href,
}: {
  title: string;
  value: string;
  href: Href;
}) {
  const router = useRouter();

  return (
    <FormRow
      onPress={() => {
        router.push(href);
      }}
    >
      <Text modifiers={[flexLeading]}>{title}</Text>
      <Text modifiers={[fg.secondary]}>{value}</Text>
      <Image
        systemName="chevron.right"
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </FormRow>
  );
}

export function LanguagePage() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section>
            <LanguageLink
              title={t("settings.language.app")}
              value={t("settings.language.english")}
              href="/settings/language/app"
            />
          </Section>
          <Section
            footer={
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {t("settings.language.aiOverviewDescription")}
              </Text>
            }
          >
            <LanguageLink
              title={t("settings.language.aiOverview")}
              value={t("settings.language.english")}
              href="/settings/language/ai-overview"
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}

/** Apple Settings–style language list. Selection is a no-op for now. */
export function LanguageOptionsPage() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section>
            <FormRow onPress={() => {}}>
              <Text modifiers={[flexLeading]}>
                {t("settings.language.english")}
              </Text>
              <Image
                systemName="checkmark"
                color={color.tint}
                modifiers={[fontStyle("body")]}
              />
            </FormRow>
          </Section>
        </Form>
      </Host>
    </>
  );
}
