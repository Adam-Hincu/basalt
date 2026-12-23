import { useTranslation } from "@/i18n";
import { DisplayRegions, SideDrawer } from "@/navigation/side-drawer";
import type { ReactNode } from "react";
import { StyleSheet } from "react-native";

import { Sidebar } from "./sidebar";

/** The app's sidebar behind the main screen, or beside it in a wide window. */
export function SidebarLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <DisplayRegions style={styles.root}>
      <SideDrawer closeLabel={t("sidebar.close")} content={<Sidebar />}>
        {children}
      </SideDrawer>
    </DisplayRegions>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
