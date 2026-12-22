import { useTranslation } from "@/i18n";
import { SidebarLayout } from "@/navigation/sidebar";
import { SlidingTabs, type SlidingTab } from "@/navigation/sliding-tabs";
import { useRouter } from "expo-router";
import { useMemo } from "react";

/**
 * Trial screens for parts that are not in the app yet, the prompt input and the
 * sliding tab bar, together with the app's own sidebar and headers.
 */
export function PlaygroundLayout() {
  const { t } = useTranslation();
  const router = useRouter();
  const tabs = useMemo<SlidingTab[]>(
    () => [
      {
        name: "(ask)",
        href: "/playground",
        label: t("devTools.playground.ask"),
        icon: "bubble.left",
        selectedIcon: "bubble.left.fill",
        ownBlur: true,
      },
      {
        name: "notes",
        href: "/playground/notes",
        label: t("notes.title"),
        icon: "doc.text",
        selectedIcon: "doc.text.fill",
      },
      {
        name: "drafts",
        href: "/playground/drafts",
        label: t("drafts.title"),
        icon: "square.dashed",
        selectedIcon: "square.dashed.inset.filled",
      },
    ],
    [t],
  );

  return (
    <SidebarLayout
      onOpenList={(list) =>
        router.navigate(
          list === "notes" ? "/playground/notes" : "/playground/drafts",
        )
      }
    >
      <SlidingTabs tabs={tabs} />
    </SidebarLayout>
  );
}
