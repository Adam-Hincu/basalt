import { useTranslation } from "@/i18n";
import { SideDrawer } from "@/navigation/side-drawer";
import type { ReactNode } from "react";

import { Sidebar } from "./sidebar";

/** The app's sidebar behind the main screen. */
export function SidebarLayout({ children }: { children: ReactNode }) {
  const { t } = useTranslation();

  return (
    <SideDrawer closeLabel={t("sidebar.close")} content={<Sidebar />}>
      {children}
    </SideDrawer>
  );
}
