import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { NavigationStack } from "@/components/ui/navigation-stack";
import {
  avatar,
  color,
  fg,
  fontStyle,
  hostStyle,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Form,
  Host,
  HStack,
  Section,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  contentShape,
  frame,
  listRowBackground,
  multilineTextAlignment,
  presentationDetents,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import type { ReactNode } from "react";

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

/** Shared account settings — used as a stack screen and inside the profile sheet. */
export function AccountPage() {
  const { t } = useTranslation();

  return (
    <Form>
      <Section>
        <AccountHero />
      </Section>
      <Section>
        <Button onPress={() => {}} modifiers={[buttonStyle("plain")]}>
          <HStack
            modifiers={[
              frame({ maxWidth: Infinity }),
              contentShape(shapes.rectangle()),
            ]}
          >
            <Spacer />
            <Text modifiers={[fg.primary]}>{t("settings.account.signIn")}</Text>
            <Spacer />
          </HStack>
        </Button>
      </Section>
    </Form>
  );
}

/** Settings stack presentation of `AccountPage`. */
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

type AccountSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
  anchor: ReactNode;
};

/** Full-height sheet presentation of `AccountPage`. */
export function AccountSheet({
  isPresented,
  onIsPresentedChange,
  anchor,
}: AccountSheetProps) {
  const { t } = useTranslation();

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={onIsPresentedChange}
      anchor={anchor}
    >
      <NavigationStack
        modifiers={[presentationDetents(["large"], { selection: "large" })]}
      >
        <NavigationStack.Header
          title={t("settings.account.title")}
          toolbarBackgroundVisibility="hidden"
        >
          <NavigationStack.Toolbar placement="topBarTrailing">
            <NavigationStack.CloseButton
              onPress={() => onIsPresentedChange(false)}
            />
          </NavigationStack.Toolbar>
        </NavigationStack.Header>
        <AccountPage />
      </NavigationStack>
    </BottomSheet>
  );
}
