import { Avatar } from "@/components/ui/avatar";
import { FormRow } from "@/components/ui/form-row";
import {
  avatar,
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { TrashSheet } from "@/pages/trash/trash";
import {
  Form,
  Host,
  Image,
  Label,
  Section,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import { listRowInsets } from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter, type Href } from "expo-router";
import { useState, type ComponentProps } from "react";

type SystemImage = NonNullable<ComponentProps<typeof Label>["systemImage"]>;

function AccountRow() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <FormRow
      spacing={space.md}
      alignment="center"
      onPress={() => {
        router.push("/settings/account");
      }}
      modifiers={[
        listRowInsets({
          top: avatar.profileInset,
          leading: avatar.profileInset,
          bottom: avatar.profileInset,
          trailing: avatar.profileInset,
        }),
      ]}
    >
      <Avatar size={avatar.profile} />
      <VStack
        alignment="leading"
        spacing={space.xxs}
        modifiers={[flexLeading]}
      >
        <Text modifiers={[fontStyle("title3", { weight: "bold" }), fg.primary]}>
          {t("settings.account.signIn")}
        </Text>
        <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>
          {t("settings.account.title")}
        </Text>
      </VStack>
      <Image
        systemName="chevron.right"
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </FormRow>
  );
}

function SettingsLink({
  title,
  systemImage,
  href,
  onPress,
}: {
  title: string;
  systemImage: SystemImage;
  href?: Href;
  /** Opens something in place, such as a sheet. */
  onPress?: () => void;
}) {
  const router = useRouter();

  return (
    <FormRow
      onPress={() => {
        if (href) {
          router.push(href);
        }
        onPress?.();
      }}
    >
      <Label
        title={title}
        systemImage={systemImage}
        modifiers={[flexLeading]}
      />
      <Image
        systemName={href || onPress ? "chevron.right" : "arrow.up.right"}
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </FormRow>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const [trashOpen, setTrashOpen] = useState(false);

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section>
            <AccountRow />
          </Section>
          <Section>
            <SettingsLink
              title={t("settings.customRules.title")}
              systemImage="text.book.closed"
              href="/settings/custom-rules"
            />
          </Section>
          <Section>
            <SettingsLink
              title={t("settings.language.title")}
              systemImage="globe"
              href="/settings/language"
            />
            <SettingsLink
              title={t("settings.theme.title")}
              systemImage="circle.lefthalf.filled"
              href="/settings/theme"
            />
          </Section>
          <Section>
            <SettingsLink
              title={t("settings.invite.title")}
              systemImage="person.badge.plus"
            />
            <SettingsLink
              title={t("settings.rate.title")}
              systemImage="star"
            />
          </Section>
          <Section>
            <SettingsLink
              title={t("settings.help.title")}
              systemImage="questionmark.circle"
            />
            <SettingsLink
              title={t("settings.website.title")}
              systemImage="safari"
            />
          </Section>
          <Section>
            <SettingsLink
              title={t("trash.title")}
              systemImage="trash"
              onPress={() => setTrashOpen(true)}
            />
          </Section>
          <Section>
            <SettingsLink
              title={t("settings.about.title")}
              systemImage="info.circle"
              href="/settings/about"
            />
          </Section>
        </Form>
      </Host>
      <Host style={hostStyle.presentation} seedColor={color.tint}>
        <TrashSheet isPresented={trashOpen} onIsPresentedChange={setTrashOpen} />
      </Host>
    </>
  );
}
