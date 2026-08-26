import { useTranslation } from "@/i18n";
import { Form, Section } from "@expo/ui/swift-ui";
import { AboutRow } from "./about";
import { InviteRow } from "./invite";
import { LanguageRow } from "./language";
import { ThemeRow } from "./theme-row";

/** Inset grouped settings body. */
export function SettingsForm() {
  const { t } = useTranslation();

  return (
    <Form>
      <Section>
        <LanguageRow
          label={t("settings.appLanguage")}
          setting="appLanguage"
        />
        <LanguageRow
          label={t("settings.aiLanguage")}
          setting="aiLanguage"
        />
      </Section>
      <Section>
        <ThemeRow />
      </Section>
      <Section>
        <InviteRow />
      </Section>
      <Section>
        <AboutRow />
      </Section>
    </Form>
  );
}
