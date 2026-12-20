import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { FormRow } from "@/components/ui/form-row";
import { NavigationStack } from "@/components/ui/navigation-stack";
import {
  avatar,
  color,
  fg,
  fontStyle,
  hostStyle,
  keepHostView,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { signIn, signOut, useAccount } from "@/api/account";
import { notifyError, notifySuccess, tapLight } from "@/haptics";
import {
  Button,
  ConfirmationDialog,
  Form,
  Host,
  HStack,
  Image,
  LabeledContent,
  ProgressView,
  SecureField,
  Section,
  Spacer,
  Text,
  VStack,
  useNativeState,
} from "@expo/ui/swift-ui";
import {
  disabled,
  frame,
  listRowBackground,
  multilineTextAlignment,
  onSubmit,
  presentationDetents,
  submitLabel,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useState, type ReactNode } from "react";

function AccountHero() {
  const { t } = useTranslation();
  const account = useAccount();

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
          {account.connected ? t("settings.account.connected") : t("settings.account.signIn")}
        </Text>
        <Text
          modifiers={[
            fontStyle("subheadline"),
            fg.secondary,
            multilineTextAlignment("center"),
          ]}
        >
          {account.connected ? account.host : t("settings.account.title")}
        </Text>
      </VStack>
    </VStack>
  );
}

type SignInState = "idle" | "checking" | "invalid" | "offline";

function SignInSection() {
  const { t } = useTranslation();
  const [key, setKey] = useState("");
  const [state, setState] = useState<SignInState>("idle");
  const text = useNativeState("");
  const canSubmit = key.trim().length > 0 && state !== "checking";

  const submit = async () => {
    if (!canSubmit) return;
    setState("checking");
    const verdict = await signIn(key);
    if (verdict === "ok") {
      notifySuccess();
      setKey("");
      text.set("");
      setState("idle");
    } else {
      notifyError();
      setState(verdict);
    }
  };

  return (
    <>
      <Section
        footer={
          <Text modifiers={[fontStyle("footnote"), state === "invalid" || state === "offline" ? fg.destructive : fg.secondary]}>
            {state === "invalid"
              ? t("settings.account.invalidKey")
              : state === "offline"
                ? t("settings.account.offline")
                : t("settings.account.keyFooter")}
          </Text>
        }
      >
        <SecureField
          text={text}
          placeholder={t("settings.account.keyPlaceholder")}
          onTextChange={(text) => {
            setKey(text);
            if (state === "invalid" || state === "offline") setState("idle");
          }}
          modifiers={[onSubmit(() => void submit()), submitLabel("go"), disabled(state === "checking")]}
        />
      </Section>
      <Section>
        <FormRow onPress={canSubmit ? () => void submit() : undefined}>
          <Spacer />
          {state === "checking" ? (
            <ProgressView />
          ) : (
            <Text modifiers={[canSubmit ? fg.tint : fg.tertiary]}>{t("settings.account.signIn")}</Text>
          )}
          <Spacer />
        </FormRow>
      </Section>
    </>
  );
}

function ConnectedSection() {
  const { t } = useTranslation();
  const account = useAccount();
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <Section>
        <LabeledContent label={t("settings.account.server")}>
          <Text modifiers={[fg.secondary]}>{account.host}</Text>
        </LabeledContent>
        <LabeledContent label={t("settings.account.status")}>
          <HStack spacing={space.xs} alignment="center">
            <Image systemName="checkmark.circle.fill" color={color.success} />
            <Text modifiers={[fg.secondary]}>{t("settings.account.connected")}</Text>
          </HStack>
        </LabeledContent>
      </Section>
      {account.source === "keychain" ? (
        <Section>
          <ConfirmationDialog
            title={t("settings.account.signOutTitle")}
            isPresented={confirming}
            onIsPresentedChange={setConfirming}
            titleVisibility="visible"
          >
            <ConfirmationDialog.Trigger>
              <FormRow
                onPress={() => {
                  tapLight();
                  setConfirming(true);
                }}
              >
                <Spacer />
                <Text modifiers={[fg.destructive]}>{t("settings.account.signOut")}</Text>
                <Spacer />
              </FormRow>
            </ConfirmationDialog.Trigger>
            <ConfirmationDialog.Actions>
              <Button
                role="destructive"
                label={t("settings.account.signOut")}
                onPress={() => {
                  setConfirming(false);
                  void signOut();
                }}
              />
              <Button role="cancel" label={t("actions.cancel")} onPress={() => setConfirming(false)} />
            </ConfirmationDialog.Actions>
            <ConfirmationDialog.Message>
              <Text>{t("settings.account.signOutMessage")}</Text>
            </ConfirmationDialog.Message>
          </ConfirmationDialog>
        </Section>
      ) : null}
    </>
  );
}

/** Shared account settings — used as a stack screen and inside the profile sheet. */
export function AccountPage() {
  const account = useAccount();

  return (
    <Form>
      <Section>
        <AccountHero />
      </Section>
      {account.connected ? <ConnectedSection /> : <SignInSection />}
    </Form>
  );
}

/** Settings stack presentation of `AccountPage`. */
export function AccountSettingsPage() {
  return (
    <>
      <Stack.Header style={{ backgroundColor: "transparent" }} />
      <Host style={hostStyle.screen} seedColor={color.tint} {...keepHostView}>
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
