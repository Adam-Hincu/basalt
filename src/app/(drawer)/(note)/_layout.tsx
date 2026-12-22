import { useTranslation } from "@/i18n";
import { useActiveItem } from "@/library";
import { SlidingTabs, type SlidingTab } from "@/navigation/sliding-tabs";
import { useMemo } from "react";

export const unstable_settings = {
  initialRouteName: "(chat)",
};

/** A note's two sides: the chat about it, and the note itself. */
export default function NoteTabsLayout() {
  const { t } = useTranslation();
  const active = useActiveItem();
  const tabs = useMemo<SlidingTab[]>(
    () => [
      {
        name: "(chat)",
        href: "/",
        label: t("note.chat"),
        icon: "bubble.left",
        selectedIcon: "bubble.left.fill",
        ownBlur: true,
      },
      {
        name: "note",
        href: "/note",
        label: t("note.title"),
        icon: "doc.text",
        selectedIcon: "doc.text.fill",
      },
    ],
    [t],
  );

  return <SlidingTabs tabs={tabs} barHidden={!active} />;
}
