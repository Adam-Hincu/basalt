import { sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Drawer } from "expo-router/drawer";
import type { ReactNode } from "react";

import { Sidebar, type SidebarList } from "./sidebar";
import { SidebarScene } from "./sidebar-scene";

type SidebarDrawerProps = {
  /** A section title was tapped. */
  onOpenList: (list: SidebarList) => void;
  /** `Drawer.Screen`s, where the routes need options. */
  children?: ReactNode;
};

/** Drawer navigator with the sidebar, its motion, and its gestures. */
export function SidebarDrawer({ onOpenList, children }: SidebarDrawerProps) {
  const { t } = useTranslation();

  return (
    <Drawer
      // Every screen is laid out up front and stays in place. The sidebar opens
      // one while the current one is still slid aside, and a navigation bar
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
      screenLayout={({ children: screen }) => (
        <SidebarScene>{screen}</SidebarScene>
      )}
      drawerContent={({ navigation }) => (
        <Sidebar
          onClose={() => navigation.closeDrawer()}
          onOpenList={onOpenList}
        />
      )}
    >
      {children}
    </Drawer>
  );
}
