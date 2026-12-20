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
  keepHostView,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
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
import { useAccount } from "@/api/account";
import { canRate, inviteFriend, links, openLink, rate } from "@/constants/links";
import { useEffect, useState, type ComponentProps } from "react";

type SystemImage = NonNullable<ComponentProps<typeof Label>["systemImage"]>;

function AccountRow() {
  const { t } = useTranslation();
  const router = useRouter();
  const account = useAccount();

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
          {account.connected ? t("settings.account.title") : t("settings.account.signIn")}
        </Text>
        <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>
          {account.connected ? account.host : t("settings.account.signInHint")}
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
  onPress?: () => void;
}) {
  const router = useRouter();

  return (
    <FormRow
      onPress={() => {
        if (href) {
          router.push(href);
        } else {
          onPress?.();
        }
      }}
    >
      <Label
        title={title}
        systemImage={systemImage}
        modifiers={[flexLeading]}
      />
      <Image
        systemName={href ? "chevron.right" : "arrow.up.right"}
        color={color.tertiaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
    </FormRow>
  );
}

export function SettingsPage() {
  const { t } = useTranslation();
  const [rateable, setRateable] = useState(false);

  useEffect(() => {
    void canRate().then(setRateable);
  }, []);

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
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
              onPress={() => void inviteFriend(t("settings.invite.message"))}
            />
            {rateable ? (
              <SettingsLink
                title={t("settings.rate.title")}
                systemImage="star"
                onPress={() => void rate()}
              />
            ) : null}
          </Section>
          <Section>
            <SettingsLink
              title={t("settings.help.title")}
              systemImage="questionmark.circle"
              onPress={() => void openLink(links.help)}
            />
            <SettingsLink
              title={t("settings.website.title")}
              systemImage="safari"
              onPress={() => void openLink(links.website)}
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
