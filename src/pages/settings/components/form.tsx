import { useTranslation } from "@/i18n";
import { Form, Section } from "@expo/ui/swift-ui";
import { AboutRow } from "./about";
import { InviteRow } from "./invite";
import { LanguagePicker } from "./language";
import { ThemeRow } from "./theme-row";

/** Inset grouped settings body. */
export function SettingsForm() {
  const { t } = useTranslation();

  return (
    <Form>
      <Section>
        <LanguagePicker
          label={t("settings.appLanguage")}
          setting="appLanguage"
        />
        <LanguagePicker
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
