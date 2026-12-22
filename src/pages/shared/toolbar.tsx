import { useOpenRecordSheet } from "@/components/record-sheet/record-sheet";
import { DEVELOPMENT_MODE } from "@/constants/development";
import { color, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { useSideDrawer } from "@/navigation/side-drawer";
import { TrashSheet } from "@/pages/trash/trash";
import { Host } from "@expo/ui/swift-ui";
import { Stack, useRouter } from "expo-router";
import { useState } from "react";

/**
 * Header buttons, and the record button at the bottom. Render it after the
 * screen's list: UIKit takes the first view for the one that scrolls, and the
 * header follows that one.
 */
export function Toolbar() {
  const { t } = useTranslation();
  const router = useRouter();
  const { open } = useSideDrawer();
  const openRecordSheet = useOpenRecordSheet();
  const [trashOpen, setTrashOpen] = useState(false);

  return (
    <>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button
          icon="line.3.horizontal"
          separateBackground
          tintColor={color.label}
          onPress={open}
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
      </Stack.Toolbar>
      <Stack.Toolbar placement="bottom">
        <Stack.Toolbar.Spacer />
        <Stack.Toolbar.Button icon="mic.fill" onPress={openRecordSheet}>
          {t("sidebar.record")}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Host
        pointerEvents="none"
        seedColor={color.tint}
        style={hostStyle.presentation}
      >
        <TrashSheet isPresented={trashOpen} onIsPresentedChange={setTrashOpen} />
      </Host>
    </>
  );
}
