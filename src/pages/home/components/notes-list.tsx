import { NOTES_LIST_PAGE_SIZE, type NoteSummary } from "@/api/audio";
import { recordButtonClearance } from "@/components/record/record-button";
import { color, pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { List, ProgressView, Rectangle, Section } from "@expo/ui/swift-ui";
import {
    accessibilityLabel,
    frame,
    listRowBackground,
    listRowInsets,
    listRowSeparator,
    listStyle,
    onAppear,
    opacity,
    progressViewStyle,
    refreshable,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import { useCallback } from "react";

import { useVisibleListWindow } from "../hooks/use-visible-list-window";
import { HomeListItem } from "./list-item";

export type HomeNotesListProps = {
  notes: readonly NoteSummary[];
  onRefresh: () => Promise<void>;
  onDelete: (id: string) => void;
};

export function HomeNotesList({
  notes,
  onRefresh,
  onDelete,
}: HomeNotesListProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { visibleItems, hasMore, revealMore } = useVisibleListWindow(
    notes,
    NOTES_LIST_PAGE_SIZE,
  );

  const openNote = useCallback(
    (id: string) => {
      router.push({
        pathname: "/note/[id]",
        params: { id },
      });
    },
    [router],
  );

  return (
    <List modifiers={[listStyle("insetGrouped"), refreshable(onRefresh)]}>
      <Section>
        {visibleItems.map((note) => (
          <HomeListItem
            key={note.id}
            note={note}
            onPress={openNote}
            onDelete={onDelete}
          />
        ))}
        {hasMore ? (
          <ProgressView
            key={visibleItems.length}
            modifiers={[
              progressViewStyle("circular"),
              frame({ maxWidth: Infinity, alignment: "center" }),
              pad.y("lg"),
              listRowSeparator("hidden"),
              listRowBackground(color.groupedBackground),
              onAppear(revealMore),
              accessibilityLabel(t("home.loadingMore")),
            ]}
          />
        ) : null}
      </Section>
      <Rectangle
        modifiers={[
          frame({ height: recordButtonClearance, maxWidth: Infinity }),
          opacity(0),
          listRowSeparator("hidden"),
          listRowBackground(color.groupedBackground),
          listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
        ]}
      />
    </List>
  );
}
