import { signIn, type SignInProvider } from "@/account";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { QuietButton, SheetMessage } from "@/components/ui/message-sheet";
import { WideButton } from "@/components/ui/wide-button";
import { color, hostStyle, messageSheet } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, Image, VStack } from "@expo/ui/swift-ui";
import {
  aspectRatio,
  frame,
  padding,
  resizable,
} from "@expo/ui/swift-ui/modifiers";
import { useAssets } from "expo-asset";
import { useRef, useState, type ComponentProps } from "react";
import { Alert } from "react-native";

const googleLogo = require("@/assets/images/sign-in/google.png");

export type SignInSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
  /** Why to sign in, in a few words. It is different every time. */
  title: string;
  description: string;
  icon?: ComponentProps<typeof Image>["systemName"];
  /** There is an account now. Close the sheet, and go on. */
  onSignedIn: () => void;
};

/**
 * Asks to sign in, with Google or Apple. It slides up over whatever needs the
 * account, so render it next to that, not inside of a `Host`.
 */
export function SignInSheet({
  isPresented,
  onIsPresentedChange,
  title,
  description,
  icon,
  onSignedIn,
}: SignInSheetProps) {
  const { t } = useTranslation();
  const [logos] = useAssets([googleLogo]);
  const googleUri = logos?.[0]?.localUri;
  const [busy, setBusy] = useState<SignInProvider | null>(null);
  const attempt = useRef<AbortController | null>(null);

  const cancel = () => {
    attempt.current?.abort();
    attempt.current = null;
    setBusy(null);
  };

  const start = async (provider: SignInProvider) => {
    const controller = new AbortController();
    attempt.current = controller;
    setBusy(provider);
    const result = await signIn(provider, controller.signal);
    if (attempt.current !== controller) return;
    attempt.current = null;
    if (result === "signedIn") {
      // Stays busy while the sheet goes, so the buttons do not come back.
      onSignedIn();
      return;
    }
    setBusy(null);
    if (result === "failed") {
      Alert.alert(t("signIn.failed.title"), t("signIn.failed.message"), [
        { text: t("actions.ok") },
      ]);
    }
  };

  return (
    <Host style={hostStyle.presentation}>
      <BottomSheet
        grouped
        fitToContents
        isPresented={isPresented}
        onIsPresentedChange={(next) => {
          if (!next) cancel();
          onIsPresentedChange(next);
        }}
        onDismiss={() => setBusy(null)}
      >
        <VStack
          spacing={messageSheet.gap}
          modifiers={[
            frame({ maxWidth: messageSheet.maxWidth }),
            padding({
              top: messageSheet.paddingTop,
              horizontal: messageSheet.paddingX,
            }),
          ]}
        >
          <SheetMessage
            tinted
            icon={icon}
            title={title}
            description={description}
          />
          <VStack spacing={messageSheet.buttonGap}>
            <WideButton
              label={t("signIn.google")}
              icon={
                googleUri ? (
                  <Image
                    uiImage={googleUri}
                    modifiers={[
                      resizable(),
                      aspectRatio({ ratio: 1, contentMode: "fit" }),
                      frame({
                        width: messageSheet.logo,
                        height: messageSheet.logo,
                      }),
                    ]}
                  />
                ) : undefined
              }
              fill={color.secondaryGroupedBackground}
              labelColor={color.label}
              busy={busy === "google"}
              isDisabled={busy === "apple"}
              onPress={() => void start("google")}
            />
            <WideButton
              label={t("signIn.apple")}
              icon={
                <Image
                  systemName="apple.logo"
                  size={messageSheet.logo}
                  color={color.background}
                />
              }
              fill={color.label}
              labelColor={color.background}
              busy={busy === "apple"}
              isDisabled={busy === "google"}
              onPress={() => void start("apple")}
            />
            <QuietButton
              label={busy ? t("actions.cancel") : t("signIn.notNow")}
              onPress={busy ? cancel : () => onIsPresentedChange(false)}
            />
          </VStack>
        </VStack>
      </BottomSheet>
    </Host>
  );
}
