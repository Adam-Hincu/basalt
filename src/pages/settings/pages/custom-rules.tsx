import { CUSTOM_RULES_MAX, getPreferences, setPreferences } from "@/api/preferences";
import { color, fg, fontStyle, hostStyle, keepHostView, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Form, Host, HStack, Section, Spacer, Text, TextField, useNativeState } from "@expo/ui/swift-ui";
import { frame, lineLimit, monospacedDigit } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";

const SAVE_DELAY_MS = 400;

export function CustomRulesPage() {
  const { t } = useTranslation();
  const [initial] = useState(() => getPreferences().customRules);
  const text = useNativeState(initial);
  const [length, setLength] = useState(initial.length);
  const pending = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (pending.current != null) {
      setPreferences({ customRules: pending.current });
      pending.current = null;
    }
  };

  // Save what was typed when leaving the screen.
   
  useEffect(() => () => flush(), []);

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
        <Form>
          <Section
            footer={
              <HStack spacing={space.sm} alignment="top">
                <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                  {t("settings.customRules.footer", { max: CUSTOM_RULES_MAX })}
                </Text>
                <Spacer />
                <Text modifiers={[fontStyle("footnote"), fg.tertiary, monospacedDigit()]}>
                  {t("settings.customRules.count", { count: length, max: CUSTOM_RULES_MAX })}
                </Text>
              </HStack>
            }
          >
            <TextField
              text={text}
              axis="vertical"
              maxLength={CUSTOM_RULES_MAX}
              placeholder={t("settings.customRules.placeholder")}
              onTextChange={(value) => {
                setLength(value.length);
                pending.current = value;
                if (timer.current) clearTimeout(timer.current);
                timer.current = setTimeout(flush, SAVE_DELAY_MS);
              }}
              modifiers={[lineLimit(6, { reservesSpace: true }), frame({ minHeight: space.xxxl * 4, alignment: "topLeading" })]}
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}
