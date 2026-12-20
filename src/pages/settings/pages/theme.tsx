import { getAppearancePreference, setAppearancePreference } from "@/appearance";
import { FormRow } from "@/components/ui/form-row";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  keepHostView,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Form, Host, Image, Section, Text } from "@expo/ui/swift-ui";
import { Stack } from "expo-router";
import { useState } from "react";

const options = [
  { value: "light", titleKey: "settings.theme.light" },
  { value: "dark", titleKey: "settings.theme.dark" },
  { value: "system", titleKey: "settings.theme.system" },
] as const;

export function ThemePage() {
  const { t } = useTranslation();
  const [preference, setPreference] = useState(getAppearancePreference);

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
        <Form>
          <Section
            footer={
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {t("settings.theme.systemDescription")}
              </Text>
            }
          >
            {options.map((option) => {
              const selected = preference === option.value;

              return (
                <FormRow
                  key={option.value}
                  onPress={() => {
                    setAppearancePreference(option.value);
                    setPreference(option.value);
                  }}
                >
                  <Text modifiers={[flexLeading]}>{t(option.titleKey)}</Text>
                  {selected ? (
                    <Image
                      systemName="checkmark"
                      color={color.tint}
                      modifiers={[fontStyle("body")]}
                    />
                  ) : null}
                </FormRow>
              );
            })}
          </Section>
        </Form>
      </Host>
    </>
  );
}
