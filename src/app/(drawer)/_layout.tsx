import { HeaderRecordSheet } from "@/components/record-sheet/header-record-sheet";
import { loadLibrary, useActiveItem } from "@/library";
import { SidebarLayout } from "@/navigation/sidebar";
import { StackedTabs } from "@/navigation/stacked-tabs";
import { useLaunchPreview } from "@/preview";
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect, useRef } from "react";

export const unstable_settings = {
  initialRouteName: "(note)",
};

const tabs = [
  { name: "(note)", href: "/" },
  { name: "recording", href: "/recording" },
] as const;

/** The router has to be there before it can go anywhere. */
const START_MS = 500;

/**
 * Main screen: the item picked in the sidebar behind it. A note opens on its
 * chat; a recording has a screen of its own.
 */
export default function DrawerLayout() {
  const router = useRouter();
  const active = useActiveItem();
  const activeId = active?.id;
  const kind = active?.kind;

  // Only once another item is picked: the app starts on a note, where the router
  // starts too, and navigating while it still mounts throws.
  const shown = useRef({ id: activeId, kind });
  useEffect(() => {
    const before = shown.current;
    if (before.id === activeId && before.kind === kind) return;
    shown.current = { id: activeId, kind };
    if (kind === "recording") router.navigate("/recording");
    // Its notes have just been generated: they are what to look at.
    else router.navigate(before.id === activeId ? "/note" : "/");
  }, [activeId, kind, router]);

  // The router starts on a note. With recordings only, it has to go there first.
  const startKind = useRef(kind);
  useEffect(() => {
    if (startKind.current !== "recording") return;
    const timeout = setTimeout(() => router.navigate("/recording"), START_MS);
    return () => clearTimeout(timeout);
  }, [router]);

  // Fresh from the account. Until then there is what the iPhone still has.
  useEffect(() => void loadLibrary(), []);

  useLaunchPreview();

  useEffect(() => SplashScreen.hide(), []);

  return (
    <SidebarLayout>
      <StackedTabs tabs={tabs} />
      <HeaderRecordSheet />
    </SidebarLayout>
  );
}
