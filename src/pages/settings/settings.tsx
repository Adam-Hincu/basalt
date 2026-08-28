import { Avatar } from "@/components/ui/avatar";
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
import {
  Form,
  Host,
  HStack,
  Image,
  Label,
  Section,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  contentShape,
  listRowInsets,
  onTapGesture,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter, type Href } from "expo-router";
import type { ComponentProps } from "react";

type SystemImage = NonNullable<ComponentProps<typeof Label>["systemImage"]>;

function AccountRow() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <HStack
      spacing={space.md}
      alignment="center"
      modifiers={[
        listRowInsets({
          top: avatar.profileInset,
          leading: avatar.profileInset,
          bottom: avatar.profileInset,
          trailing: avatar.profileInset,
        }),
        contentShape(shapes.rectangle()),
        onTapGesture(() => {
          router.push("/settings/account");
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
          {t("settings.account.subtitle")}
        </Text>
      </VStack>
      <Spacer />
      <Image
        systemName="chevron.right"
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </HStack>
  );
}

function SettingsLink({
  title,
  systemImage,
  href,
}: {
  title: string;
  systemImage: SystemImage;
  href?: Href;
}) {
  const router = useRouter();

  return (
    <HStack
      modifiers={[
        contentShape(shapes.rectangle()),
        onTapGesture(() => {
          if (href) {
            router.push(href);
          }
        }),
      ]}
    >
      <Label
        title={title}
        systemImage={systemImage}
        modifiers={[flexLeading]}
      />
      <Spacer />
      <Image
        systemName={href ? "chevron.right" : "arrow.up.right"}
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </HStack>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();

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
              title={t("settings.contact.title")}
              systemImage="envelope"
            />
            <SettingsLink
              title={t("settings.website.title")}
              systemImage="safari"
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
    </>
  );
}
