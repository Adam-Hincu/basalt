import { useAccount } from "@/account";
import { AccountSheet } from "@/components/account/account-sheet";
import {
  SignInSheet,
  useSignInGate,
  useSignInText,
} from "@/components/sign-in";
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

/** Who is signed in, or a way to. */
function AccountRow({ onPress }: { onPress: () => void }) {
  const { t } = useTranslation();
  const state = useAccount();
  const account = state.status === "signedIn" ? state.account : null;

  return (
    <FormRow
      spacing={space.md}
      alignment="center"
      onPress={onPress}
      modifiers={[
        listRowInsets({
          top: avatar.profileInset,
          leading: avatar.profileInset,
          bottom: avatar.profileInset,
          trailing: avatar.profileInset,
        }),
      ]}
    >
      <Avatar image={account?.imageUri} size={avatar.profile} />
      <VStack
        alignment="leading"
        spacing={space.xxs}
        modifiers={[flexLeading]}
      >
        <Text modifiers={[fontStyle("title3", { weight: "bold" }), fg.primary]}>
          {account?.name ?? t("settings.account.signIn")}
        </Text>
        <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>
          {account?.email ?? t("settings.account.title")}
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
}: {
  title: string;
  systemImage: SystemImage;
  href?: Href;
}) {
  const router = useRouter();

  return (
    <FormRow
      onPress={() => {
        if (href) {
          router.push(href);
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
  const [accountOpen, setAccountOpen] = useState(false);
  const gate = useSignInGate();
  const signInText = useSignInText("settings");
  const signedIn = useAccount().status === "signedIn";

  const openAccount = () =>
    signedIn ? setAccountOpen(true) : gate.run(() => {});

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section>
            <AccountRow onPress={openAccount} />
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
              title={t("settings.about.title")}
              systemImage="info.circle"
              href="/settings/about"
            />
          </Section>
        </Form>
      </Host>
      <SignInSheet {...gate.sheet} {...signInText} />
      <AccountSheet
        isPresented={accountOpen}
        onIsPresentedChange={setAccountOpen}
      />
    </>
  );
}
