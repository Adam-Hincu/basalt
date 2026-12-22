import {
  RecordSheet,
  RecordSheetContext,
} from "@/components/record-sheet/record-sheet";
import { SidebarDrawer } from "@/navigation/sidebar/sidebar-drawer";
import { useRouter } from "expo-router";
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
  const router = useRouter();
  const [recordOpen, setRecordOpen] = useState(false);
  const openRecordSheet = useCallback(() => setRecordOpen(true), []);

  return (
    <RecordSheetContext value={openRecordSheet}>
      <SidebarDrawer
        onOpenList={(list) => router.navigate(list === "notes" ? "/" : "/drafts")}
      >
        <Drawer.Screen name="(notes)" />
        <Drawer.Screen name="drafts" />
      </SidebarDrawer>
      <RecordSheet isPresented={recordOpen} onIsPresentedChange={setRecordOpen} />
    </RecordSheetContext>
  );
}
