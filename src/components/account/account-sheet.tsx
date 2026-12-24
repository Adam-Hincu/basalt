import {
  deleteAccount,
  signOut,
  useAccount,
  type Account,
} from "@/account";
import { Avatar } from "@/components/ui/avatar";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { WideButton } from "@/components/ui/message-sheet";
import {
  avatar,
  color,
  fg,
  fontStyle,
  hostStyle,
  messageSheet,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Host, Text, VStack } from "@expo/ui/swift-ui";
import { frame, multilineTextAlignment, padding } from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { Alert } from "react-native";

type AccountSheetProps = {
  isPresented: boolean;
  onIsPresentedChange: (isPresented: boolean) => void;
};

/** Who is signed in, and the two ways to leave. */
export function AccountSheet({
  isPresented,
  onIsPresentedChange,
}: AccountSheetProps) {
  const { t } = useTranslation();
  const state = useAccount();
  const [deleting, setDeleting] = useState(false);
  // Stays while the sheet closes after signing out.
  const [shown, setShown] = useState<Account | null>(null);
  const account = state.status === "signedIn" ? state.account : null;
  if (account && account !== shown) setShown(account);

  const confirmSignOut = () =>
    Alert.alert(
      t("settings.account.signOutConfirm.title"),
      t("settings.account.signOutConfirm.message"),
      [
        { text: t("actions.cancel"), style: "cancel" },
        {
          text: t("settings.account.signOut"),
          style: "destructive",
          onPress: () => {
            onIsPresentedChange(false);
            void signOut();
          },
        },
      ],
    );

  const confirmDelete = () =>
    Alert.alert(
      t("settings.account.deleteConfirm.title"),
      t("settings.account.deleteConfirm.message"),
      [
        { text: t("actions.cancel"), style: "cancel" },
        {
          text: t("actions.delete"),
          style: "destructive",
          onPress: () => void remove(),
        },
      ],
    );

  const remove = async () => {
    setDeleting(true);
    const deleted = await deleteAccount();
    setDeleting(false);
    if (deleted) {
      onIsPresentedChange(false);
      return;
    }
    Alert.alert(
      t("settings.account.deleteFailed.title"),
      t("settings.account.deleteFailed.message"),
      [{ text: t("actions.ok") }],
    );
  };

  return (
    <Host style={hostStyle.presentation}>
      <BottomSheet
        grouped
        fitToContents
        isPresented={isPresented}
        onIsPresentedChange={onIsPresentedChange}
      >
        <VStack
          spacing={messageSheet.gap}
          modifiers={[
            frame({ maxWidth: messageSheet.maxWidth }),
            padding({
              top: messageSheet.paddingTop,
              horizontal: messageSheet.paddingX,
              bottom: messageSheet.paddingBottom,
            }),
          ]}
        >
          <VStack spacing={space.md}>
            <Avatar image={shown?.imageUri} size={avatar.sheet} />
            <VStack spacing={space.xxs}>
              <Text
                modifiers={[
                  fontStyle("title2", { weight: "semibold" }),
                  fg.primary,
                  multilineTextAlignment("center"),
                ]}
              >
                {shown?.name ?? ""}
              </Text>
              <Text
                modifiers={[
                  fontStyle("subheadline"),
                  fg.secondary,
                  multilineTextAlignment("center"),
                ]}
              >
                {shown?.email ?? ""}
              </Text>
            </VStack>
          </VStack>
          <VStack spacing={messageSheet.buttonGap}>
            <WideButton
              label={t("settings.account.signOut")}
              fill={color.secondaryGroupedBackground}
              labelColor={color.label}
              isDisabled={deleting}
              onPress={confirmSignOut}
            />
            <WideButton
              label={t("settings.account.delete")}
              fill={color.secondaryGroupedBackground}
              labelColor={color.destructive}
              busy={deleting}
              onPress={confirmDelete}
            />
          </VStack>
        </VStack>
      </BottomSheet>
    </Host>
  );
}
