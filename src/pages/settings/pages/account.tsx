import { Avatar } from "@/components/ui/avatar";
import { FormRow } from "@/components/ui/form-row";
import {
  avatar,
  color,
  fg,
  fontStyle,
  hostStyle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Form,
  Host,
  Section,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  frame,
  listRowBackground,
  multilineTextAlignment,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";

function AccountHero() {
  const { t } = useTranslation();

  return (
    <VStack
      alignment="center"
      spacing={avatar.headerToName}
      modifiers={[
        frame({ maxWidth: Infinity }),
        listRowBackground(color.groupedBackground),
      ]}
    >
      <Avatar size={avatar.header} />
      <VStack alignment="center" spacing={avatar.nameToEmail}>
        <Text
          modifiers={[
            fontStyle("title", { weight: "bold" }),
            fg.primary,
            multilineTextAlignment("center"),
          ]}
        >
          {t("settings.account.signIn")}
        </Text>
        <Text
          modifiers={[
            fontStyle("subheadline"),
            fg.secondary,
            multilineTextAlignment("center"),
          ]}
        >
          {t("settings.account.title")}
        </Text>
      </VStack>
    </VStack>
  );
}

function AccountPage() {
  const { t } = useTranslation();

  return (
    <Form>
      <Section>
        <AccountHero />
      </Section>
      <Section>
        <FormRow onPress={() => {}}>
          <Spacer />
          <Text modifiers={[fg.primary]}>{t("settings.account.signIn")}</Text>
          <Spacer />
        </FormRow>
      </Section>
    </Form>
  );
}

export function AccountSettingsPage() {
  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <AccountPage />
      </Host>
    </>
  );
}
