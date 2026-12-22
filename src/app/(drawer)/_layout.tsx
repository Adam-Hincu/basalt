import {
  RecordSheet,
  RecordSheetContext,
} from "@/components/record-sheet/record-sheet";
import { sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Sidebar } from "@/navigation/sidebar/sidebar";
import { SidebarScene } from "@/navigation/sidebar/sidebar-scene";
import { Drawer } from "expo-router/drawer";
import { useCallback, useState } from "react";

export const unstable_settings = {
  initialRouteName: "(notes)",
};

/**
 * Main navigation: the notes and drafts lists, which slide aside to uncover the
 * sidebar behind them. Notes and settings open on the root stack, above all of
 * this.
 */
export default function DrawerLayout() {
  const { t } = useTranslation();
  const [recordOpen, setRecordOpen] = useState(false);
  const openRecordSheet = useCallback(() => setRecordOpen(true), []);

  return (
    <RecordSheetContext value={openRecordSheet}>
      <Drawer
        // Both lists are laid out up front and stay in place. The sidebar opens
        // one while the screen is still pushed aside, and a navigation bar
        // first laid out off screen loses its title margin for good.
        detachInactiveScreens={false}
        screenOptions={{
          lazy: false,
          headerShown: false,
          drawerType: "back",
          drawerStyle: {
            width: sidebar.width,
            backgroundColor: sidebar.background,
          },
          // `SidebarScene` dims the screen, so the dimming gets its corners too.
          overlayColor: "transparent",
          overlayAccessibilityLabel: t("sidebar.close"),
        }}
        screenLayout={({ children }) => <SidebarScene>{children}</SidebarScene>}
        drawerContent={({ navigation }) => (
          <Sidebar onClose={() => navigation.closeDrawer()} />
        )}
      >
        <Drawer.Screen name="(notes)" />
        <Drawer.Screen name="drafts" />
      </Drawer>
      <RecordSheet isPresented={recordOpen} onIsPresentedChange={setRecordOpen} />
    </RecordSheetContext>
  );
}
