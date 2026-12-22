import { Avatar } from "@/components/ui/avatar";
import { useOpenRecordSheet } from "@/components/record-sheet/record-sheet";
import { DEVELOPMENT_MODE } from "@/constants/development";
import { avatar, color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { AccountSheet } from "@/pages/settings/pages/account";
import { TrashSheet } from "@/pages/trash/trash";
import { Button, Host, ZStack } from "@expo/ui/swift-ui";
import {
    accessibilityLabel,
    buttonStyle,
} from "@expo/ui/swift-ui/modifiers";
import { Stack, useNavigation, useRouter } from "expo-router";
import { DrawerActions } from "expo-router/react-navigation";
import { useState } from "react";

export function Toolbar() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const openRecordSheet = useOpenRecordSheet();
  const [accountOpen, setAccountOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="line.3.horizontal"
          tintColor={color.label}
          onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
        >
          {t("sidebar.open")}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        {DEVELOPMENT_MODE ? (
          <Stack.Toolbar.Button
            icon="hammer"
            separateBackground
            onPress={() => router.push("/dev-tools")}
          >
            {t("devTools.title")}
          </Stack.Toolbar.Button>
        ) : null}
        <Stack.Toolbar.Button
          icon="trash"
          separateBackground
          onPress={() => setTrashOpen(true)}
        >
          {t("actions.delete")}
        </Stack.Toolbar.Button>
        <Stack.Toolbar.View>
          <Host
            seedColor={color.tint}
            style={{ width: avatar.size, height: avatar.size }}
          >
            <ZStack>
              <AccountSheet
                isPresented={accountOpen}
                onIsPresentedChange={setAccountOpen}
                anchor={
                  <Button
                    onPress={() => setAccountOpen(true)}
                    modifiers={[
                      buttonStyle("plain"),
                      accessibilityLabel(t("actions.profile")),
                    ]}
                  >
                    <Avatar />
                  </Button>
                }
              />
              <TrashSheet
                isPresented={trashOpen}
                onIsPresentedChange={setTrashOpen}
              />
            </ZStack>
          </Host>
        </Stack.Toolbar.View>
      </Stack.Toolbar>
      <Stack.Toolbar placement="bottom">
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.Button icon="mic.fill" onPress={openRecordSheet}>
          {t("sidebar.record")}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    </>
  );
}
