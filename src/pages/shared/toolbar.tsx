import { Avatar } from "@/components/ui/avatar";
import { DEVELOPMENT_MODE } from "@/constants/development";
import { avatar, color } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Host } from "@expo/ui/swift-ui";
import { accessibilityLabel, buttonStyle } from "@expo/ui/swift-ui/modifiers";
import { Stack, useRouter } from "expo-router";

/** Navigation bar of the note lists: the avatar opens settings. */
export function Toolbar() {
  const { t } = useTranslation();
  const router = useRouter();

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.View>
          <Host
            seedColor={color.tint}
            style={{ width: avatar.size, height: avatar.size }}
          >
            <Button
              onPress={() => router.push("/settings")}
              modifiers={[
                buttonStyle("plain"),
                accessibilityLabel(t("actions.profile")),
              ]}
            >
              <Avatar />
            </Button>
          </Host>
        </Stack.Toolbar.View>
      </Stack.Toolbar>
      {DEVELOPMENT_MODE ? (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            icon="hammer"
            onPress={() => router.push("/dev-tools")}
          >
            {t("devTools.title")}
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      ) : null}
    </>
  );
}
