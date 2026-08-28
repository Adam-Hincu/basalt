import { Avatar } from "@/components/ui/avatar";
import { avatar, color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { AccountSheet } from "@/pages/settings/pages/account";
import { Button, Host } from "@expo/ui/swift-ui";
import {
    accessibilityLabel,
    buttonStyle,
} from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useState } from "react";

export function Toolbar() {
  const { t } = useTranslation();
  const [accountOpen, setAccountOpen] = useState(false);

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.View>
          <Host
            seedColor={color.tint}
            style={{ width: avatar.size, height: avatar.size }}
          >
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
          </Host>
        </Stack.Toolbar.View>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button icon="trash" onPress={() => {}}>
          {t("actions.delete")}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    </>
  );
}
