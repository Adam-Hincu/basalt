import { FormRow } from "@/components/ui/form-row";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  keepHostView,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { AI_LANGUAGES, setPreferences, usePreferences, type AiLanguage } from "@/api/preferences";
import { selection } from "@/haptics";
import { Form, Host, Image, Section, Text, VStack } from "@expo/ui/swift-ui";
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
  const aiLabel = useAiLanguageLabel();

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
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
              value={aiLabel}
              href="/settings/language/ai-overview"
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}

function languageName(code: string, locale: string) {
  try {
    const name = new Intl.DisplayNames([locale], { type: "language" }).of(code);
    return name ? name.charAt(0).toLocaleUpperCase(locale) + name.slice(1) : code;
  } catch {
    return code;
  }
}

/** Native name, so people find their language whatever the app is set to. */
function nativeName(code: string) {
  return languageName(code, code);
}

export function useAiLanguageLabel() {
  const { t, i18n } = useTranslation();
  const { aiLanguage } = usePreferences();
  return aiLanguage === "auto" ? t("settings.language.automatic") : languageName(aiLanguage, i18n.language);
}

function CheckRow({
  title,
  subtitle,
  selected,
  onPress,
}: {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <FormRow onPress={onPress}>
      <VStack alignment="leading" spacing={space.xxs} modifiers={[flexLeading]}>
        <Text modifiers={[fg.primary]}>{title}</Text>
        {subtitle ? <Text modifiers={[fontStyle("footnote"), fg.secondary]}>{subtitle}</Text> : null}
      </VStack>
      {selected ? (
        <Image systemName="checkmark" color={color.tint} modifiers={[fontStyle("body", { weight: "semibold" })]} />
      ) : null}
    </FormRow>
  );
}

/** Apple Settings–style list of the languages AI notes can be written in. */
export function AiLanguagePage() {
  const { t, i18n } = useTranslation();
  const { aiLanguage } = usePreferences();
  const choose = (value: AiLanguage) => {
    if (value === aiLanguage) return;
    selection();
    setPreferences({ aiLanguage: value });
  };

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
        <Form>
          <Section footer={<Text modifiers={[fontStyle("footnote"), fg.secondary]}>{t("settings.language.automaticDescription")}</Text>}>
            <CheckRow title={t("settings.language.automatic")} selected={aiLanguage === "auto"} onPress={() => choose("auto")} />
          </Section>
          <Section>
            {AI_LANGUAGES.filter((code) => code !== "auto").map((code) => {
              const native = nativeName(code);
              const local = languageName(code, i18n.language);
              return (
                <CheckRow
                  key={code}
                  title={native}
                  subtitle={local !== native ? local : undefined}
                  selected={aiLanguage === code}
                  onPress={() => choose(code)}
                />
              );
            })}
          </Section>
        </Form>
      </Host>
    </>
  );
}

/** App language list. English is the only translation shipped so far. */
export function LanguageOptionsPage() {
  const { t } = useTranslation();

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
        <Form>
          <Section>
            <CheckRow title={t("settings.language.english")} selected onPress={() => {}} />
          </Section>
        </Form>
      </Host>
    </>
  );
}
