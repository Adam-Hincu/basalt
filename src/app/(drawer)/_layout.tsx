import { SidebarLayout } from "@/navigation/sidebar";
import { StackedTabs } from "@/navigation/stacked-tabs";
import { useRouter } from "expo-router";

export const unstable_settings = {
  initialRouteName: "(notes)",
};

const tabs = [
  { name: "(notes)", href: "/" },
  { name: "drafts", href: "/drafts" },
] as const;

/**
 * Main navigation: the notes and drafts lists, which slide aside to uncover the
 * sidebar behind them. Notes and settings open on the root stack, above all of
 * this.
 */
export default function DrawerLayout() {
  const router = useRouter();

  return (
    <SidebarLayout
      onOpenList={(list) => router.navigate(list === "notes" ? "/" : "/drafts")}
    >
      <StackedTabs tabs={tabs} />
    </SidebarLayout>
  );
}
