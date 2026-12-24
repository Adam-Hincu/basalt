import {
  color,
  customRulesField,
  fg,
  fontStyle,
  hostStyle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  CUSTOM_RULES_MAX,
  getPreferences,
  setPreferences,
} from "@/preferences";
import {
  Form,
  Host,
  Section,
  Text,
  TextField,
  useNativeState,
} from "@expo/ui/swift-ui";
import { lineLimit } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useEffect, useRef } from "react";

/** After the last letter. */
const SAVE_MS = 800;

/** What the person wants of every note. It is saved by itself. */
export function CustomRulesPage() {
  const { t } = useTranslation();
  const text = useNativeState(getPreferences().customRules);
  const unsaved = useRef<{
    value: string;
    timeout: ReturnType<typeof setTimeout>;
  } | null>(null);

  const save = () => {
    if (!unsaved.current) return;
    clearTimeout(unsaved.current.timeout);
    setPreferences({ customRules: unsaved.current.value });
    unsaved.current = null;
  };

  const change = (value: string) => {
    if (unsaved.current) clearTimeout(unsaved.current.timeout);
    unsaved.current = null;
    if (value === getPreferences().customRules) return;
    unsaved.current = { value, timeout: setTimeout(save, SAVE_MS) };
  };

  useEffect(() => save, []);

  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section
            footer={
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {t("settings.customRules.description")}
              </Text>
            }
          >
            <TextField
              text={text}
              axis="vertical"
              maxLength={CUSTOM_RULES_MAX}
              placeholder={t("settings.customRules.placeholder")}
              onTextChange={change}
              onFocusChange={(focused) => {
                if (!focused) save();
              }}
              modifiers={[
                fontStyle("body"),
                lineLimit(customRulesField),
              ]}
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}
