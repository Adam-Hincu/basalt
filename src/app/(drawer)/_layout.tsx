import { useActiveItem } from "@/library";
import { SidebarLayout } from "@/navigation/sidebar";
import { StackedTabs } from "@/navigation/stacked-tabs";
import { useRouter } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useEffect } from "react";

export const unstable_settings = {
  initialRouteName: "(note)",
};

const tabs = [
  { name: "(note)", href: "/" },
  { name: "recording", href: "/recording" },
] as const;

/**
 * Main screen: the item picked in the sidebar behind it. A note opens on its
 * chat; a recording has a screen of its own.
 */
export default function DrawerLayout() {
  const router = useRouter();
  const active = useActiveItem();
  const activeId = active?.id;
  const isRecording = active?.kind === "recording";

  useEffect(() => {
    router.navigate(isRecording ? "/recording" : "/");
  }, [activeId, isRecording, router]);

  useEffect(() => SplashScreen.hide(), []);

  return (
    <SidebarLayout>
      <StackedTabs tabs={tabs} />
    </SidebarLayout>
  );
}
