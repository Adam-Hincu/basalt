import {
  RecordSheet,
  RecordSheetContext,
} from "@/components/record-sheet/record-sheet";
import { SidebarDrawer } from "@/navigation/sidebar/sidebar-drawer";
import { useCallback, useMemo, useState } from "react";

import { PlaygroundTabContext, type PlaygroundTab } from "./tabs";

/**
 * The app's own sidebar around the playground's screen. The only difference is
 * that its section titles switch the playground's tabs.
 */
export function PlaygroundLayout() {
  const [tab, setTab] = useState<PlaygroundTab>("ask");
  const [recordOpen, setRecordOpen] = useState(false);
  const openRecordSheet = useCallback(() => setRecordOpen(true), []);
  const tabState = useMemo(() => ({ tab, setTab }), [tab]);

  return (
    <RecordSheetContext value={openRecordSheet}>
      <PlaygroundTabContext value={tabState}>
        <SidebarDrawer onOpenList={setTab} />
      </PlaygroundTabContext>
      <RecordSheet isPresented={recordOpen} onIsPresentedChange={setRecordOpen} />
    </RecordSheetContext>
  );
}
