import { NOTES_LIST_PAGE_SIZE, type NoteSummary } from "@/api/audio";
import { recordButtonClearance } from "@/components/record/record-button";
import { color, fontStyle, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { HStack, Image, List, ProgressView, Rectangle, Section, Text } from "@expo/ui/swift-ui";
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
import { useCallback, useMemo } from "react";

import { useVisibleListWindow } from "../hooks/use-visible-list-window";
import { HomeListItem } from "./list-item";
import {
  listLayoutAnimationModifier,
  useListLayoutEpoch,
} from "./list-transition";

type SectionHeaderProps = {
  label: string;
  systemName: "pin.fill" | "note.text";
};

function SectionHeader({ label, systemName }: SectionHeaderProps) {
  return (
    <HStack
      spacing={space.xs}
      alignment="center"
      modifiers={[accessibilityLabel(label)]}
    >
      <Image systemName={systemName} modifiers={[fontStyle("footnote")]} />
      <Text>{label}</Text>
    </HStack>
  );
}

export type HomeNotesListProps = {
  notes: readonly NoteSummary[];
  onRefresh: () => Promise<void>;
  onPin: (id: string) => void;
  onDelete: (id: string) => void;
};

export function HomeNotesList({
  notes,
  onRefresh,
  onPin,
  onDelete,
}: HomeNotesListProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const { visibleItems, hasMore, revealMore } = useVisibleListWindow(
    notes,
    NOTES_LIST_PAGE_SIZE,
  );
  const pinned = useMemo(
    () => visibleItems.filter((note) => note.pinned),
    [visibleItems],
  );
  const rest = useMemo(
    () => visibleItems.filter((note) => !note.pinned),
    [visibleItems],
  );
  const layoutEpoch = useListLayoutEpoch(notes);

  const openNote = useCallback(
    (id: string, emoji: string) => {
      router.push({
        pathname: "/note/[id]",
        params: { id, emoji },
      });
    },
    [router],
  );

  const renderNote = (note: NoteSummary) => (
    <HomeListItem
      key={note.id}
      note={note}
      onPress={openNote}
      onPin={onPin}
      onDelete={onDelete}
    />
  );

  const loadingMore = hasMore ? (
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
  ) : null;

  const layoutAnimation = listLayoutAnimationModifier(layoutEpoch);

  return (
    <List
      modifiers={[
        listStyle("insetGrouped"),
        refreshable(onRefresh),
        layoutAnimation,
      ]}
    >
      {pinned.length > 0 ? (
        <Section
          key="pinned"
          header={
            <SectionHeader label={t("home.pinned")} systemName="pin.fill" />
          }
          modifiers={[layoutAnimation]}
        >
          <List.ForEach modifiers={[layoutAnimation]}>
            {pinned.map(renderNote)}
          </List.ForEach>
          {rest.length === 0 ? loadingMore : null}
        </Section>
      ) : null}
      {rest.length > 0 || pinned.length === 0 ? (
        <Section
          key="notes"
          header={
            pinned.length > 0 ? (
              <SectionHeader label={t("home.notes")} systemName="note.text" />
            ) : undefined
          }
          modifiers={[layoutAnimation]}
        >
          <List.ForEach modifiers={[layoutAnimation]}>
            {rest.map(renderNote)}
          </List.ForEach>
          {loadingMore}
        </Section>
      ) : null}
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
