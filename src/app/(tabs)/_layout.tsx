import { useTranslation } from "@/i18n";
import { SlidingTabs, type SlidingTab } from "@/navigation/sliding-tabs";
import { useMemo } from "react";

export const unstable_settings = {
  initialRouteName: "(notes)",
};

export default function TabsLayout() {
  const { t } = useTranslation();
  const tabs = useMemo<SlidingTab[]>(
    () => [
      {
        name: "(notes)",
        href: "/",
        label: t("tabs.notes"),
        icon: "doc.text",
        selectedIcon: "doc.text.fill",
      },
      {
        name: "drafts",
        href: "/drafts",
        label: t("tabs.drafts"),
        icon: "square.dashed",
        selectedIcon: "square.dashed.inset.filled",
      },
    ],
    [t],
  );

  return <SlidingTabs tabs={tabs} />;
}
