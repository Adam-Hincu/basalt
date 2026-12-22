import {
  RecordSheet,
  RecordSheetContext,
} from "@/components/record-sheet/record-sheet";
import { useTranslation } from "@/i18n";
import { SideDrawer } from "@/navigation/side-drawer";
import { useCallback, useState, type ReactNode } from "react";

import { Sidebar, type SidebarList } from "./sidebar";

type SidebarLayoutProps = {
  /** A section title was tapped. The sidebar closes by itself. */
  onOpenList: (list: SidebarList) => void;
  children: ReactNode;
};

/** The app's sidebar behind a set of screens, and the record sheet over both. */
export function SidebarLayout({ onOpenList, children }: SidebarLayoutProps) {
  const { t } = useTranslation();
  const [recordOpen, setRecordOpen] = useState(false);
  const openRecordSheet = useCallback(() => setRecordOpen(true), []);

  return (
    <RecordSheetContext value={openRecordSheet}>
      <SideDrawer
        closeLabel={t("sidebar.close")}
        content={<Sidebar onOpenList={onOpenList} />}
      >
        {children}
      </SideDrawer>
      <RecordSheet isPresented={recordOpen} onIsPresentedChange={setRecordOpen} />
    </RecordSheetContext>
  );
}
