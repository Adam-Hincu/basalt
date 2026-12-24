import { FormRow } from "@/components/ui/form-row";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { setPreferences, usePreference } from "@/preferences";
import { languageName, noteLanguages } from "@/preferences/languages";
import { Form, Host, Image, Section, Text } from "@expo/ui/swift-ui";
import { Stack, useRouter, type Href } from "expo-router";
import type { ReactNode } from "react";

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
  const noteLanguage = usePreference("language");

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
              value={
                languageName(noteLanguage) ??
                t("settings.language.sameAsRecording")
              }
              href="/settings/language/ai-overview"
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>{children}</Form>
      </Host>
    </>
  );
}

function LanguageOption({
  title,
  selected,
  onPress,
}: {
  title: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <FormRow onPress={onPress}>
      <Text modifiers={[flexLeading]}>{title}</Text>
      {selected ? (
        <Image
          systemName="checkmark"
          color={color.tint}
          modifiers={[fontStyle("body")]}
        />
      ) : null}
    </FormRow>
  );
}

/** Of the app itself. There is only one so far. */
export function AppLanguagePage() {
  const { t } = useTranslation();

  return (
    <Page>
      <Section>
        <LanguageOption
          selected
          title={t("settings.language.english")}
          onPress={() => {}}
        />
      </Section>
    </Page>
  );
}

/** Of the notes that Basalt generates. */
export function NoteLanguagePage() {
  const { t } = useTranslation();
  const chosen = usePreference("language");

  return (
    <Page>
      <Section>
        <LanguageOption
          title={t("settings.language.sameAsRecording")}
          selected={chosen === null}
          onPress={() => setPreferences({ language: null })}
        />
      </Section>
      <Section>
        {noteLanguages.map(({ code, name }) => (
          <LanguageOption
            key={code}
            title={name}
            selected={chosen === code}
            onPress={() => setPreferences({ language: code })}
          />
        ))}
      </Section>
    </Page>
  );
}
