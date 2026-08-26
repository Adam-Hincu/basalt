import { useTranslation } from "@/i18n";
import { List, Section } from "@expo/ui/swift-ui";
import { frame, listStyle } from "@expo/ui/swift-ui/modifiers";
import { AboutRow } from "./about";
import { InviteRow } from "./invite";
import { LanguagePicker } from "./language";

/** Inset grouped settings body. */
export function SettingsForm() {
  const { t } = useTranslation();

  return (
    <List
      modifiers={[
        listStyle("insetGrouped"),
        frame({ maxWidth: Infinity, maxHeight: Infinity }),
      ]}
    >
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
        <InviteRow />
      </Section>
      <Section>
        <AboutRow />
      </Section>
    </List>
  );
}
