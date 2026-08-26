import { NOTES_LIST_PAGE_SIZE, type NoteSummary } from "@/api/audio";
import { EmptyState, type EmptyStateProps } from "@/components/empty-state";
import { color, fontStyle, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  HStack,
  Image,
  List,
  ProgressView,
  Rectangle,
  ScrollView,
  Section,
  Text,
} from "@expo/ui/swift-ui";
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
import { useMemo } from "react";

import { NoteListItem, type NoteListItemModel } from "./item";
import {
  listLayoutAnimationModifier,
  useListLayoutEpoch,
} from "./layout";
import { NotesListLoading } from "./loading";
import {
  useNotesListPresence,
  type NotesListNavigation,
} from "./use-list-presence";
import { useVisibleListWindow } from "./use-visible-window";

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

export type NotesListProps = {
  notes: readonly NoteSummary[];
  onPress: (note: NoteListItemModel) => void;
  onPin?: (id: string) => void;
  onRestore?: (id: string) => void;
  onDelete: (id: string) => void;
  onRefresh?: () => Promise<void>;
  /** Extra list-row height above the first section (sheet chrome). */
  headerHeight?: number;
  /** Extra list-row height below the last section (overlay controls, sheet chrome). */
  footerHeight?: number;
  pageSize?: number;
  /** When false, every note sits in one section — no pinned header. Defaults to true. */
  groupPinned?: boolean;
  /** When true, a full trailing swipe performs delete. Defaults to true. */
  allowsFullSwipeDelete?: boolean;
};

function ListSpacer({ height }: { height: number }) {
  return (
    <Rectangle
      modifiers={[
        frame({ height, maxWidth: Infinity }),
        opacity(0),
        listRowSeparator("hidden"),
        listRowBackground(color.groupedBackground),
        listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
      ]}
    />
  );
}

export function NotesList({
  notes,
  onPress,
  onPin,
  onRestore,
  onDelete,
  onRefresh,
  headerHeight = 0,
  footerHeight = 0,
  pageSize = NOTES_LIST_PAGE_SIZE,
  groupPinned = true,
  allowsFullSwipeDelete = true,
}: NotesListProps) {
  const { t } = useTranslation();
  const { visibleItems, hasMore, revealMore } = useVisibleListWindow(
    notes,
    pageSize,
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
  const layoutAnimation = listLayoutAnimationModifier(layoutEpoch);

  const renderNote = (note: NoteSummary) => (
    <NoteListItem
      key={note.id}
      note={note}
      onPress={onPress}
      onPin={onPin}
      onRestore={onRestore}
      onDelete={onDelete}
      allowsFullSwipeDelete={allowsFullSwipeDelete}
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
        accessibilityLabel(t("list.loadingMore")),
      ]}
    />
  ) : null;

  return (
    <List
      modifiers={[
        listStyle("insetGrouped"),
        ...(onRefresh ? [refreshable(onRefresh)] : []),
        layoutAnimation,
      ]}
    >
      {headerHeight > 0 ? <ListSpacer height={headerHeight} /> : null}
      {groupPinned && pinned.length > 0 ? (
        <Section
          key="pinned"
          header={
            <SectionHeader label={t("list.pinned")} systemName="pin.fill" />
          }
          modifiers={[layoutAnimation]}
        >
          <List.ForEach modifiers={[layoutAnimation]}>
            {pinned.map(renderNote)}
          </List.ForEach>
          {rest.length === 0 ? loadingMore : null}
        </Section>
      ) : null}
      {groupPinned && (rest.length > 0 || pinned.length === 0) ? (
        <Section
          key="notes"
          header={
            pinned.length > 0 ? (
              <SectionHeader label={t("list.notes")} systemName="note.text" />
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
      {groupPinned ? null : (
        <Section key="notes" modifiers={[layoutAnimation]}>
          <List.ForEach modifiers={[layoutAnimation]}>
            {visibleItems.map(renderNote)}
          </List.ForEach>
          {loadingMore}
        </Section>
      )}
      {footerHeight > 0 ? <ListSpacer height={footerHeight} /> : null}
    </List>
  );
}

export type NotesCatalogProps = {
  notes: readonly NoteSummary[];
  onPress: (note: NoteListItemModel) => void;
  onPin?: (id: string) => void;
  onRestore?: (id: string) => void;
  onDelete: (id: string) => void;
  /** False until the first catalog read finishes. Defaults to true. */
  ready?: boolean;
  /**
   * Stack navigation for the host screen. Unmounts rows while covered and
   * remounts after pop. Omit in sheets — they stay mounted.
   */
  navigation?: NotesListNavigation;
  onRefresh?: () => Promise<void>;
  headerHeight?: number;
  footerHeight?: number;
  pageSize?: number;
  groupPinned?: boolean;
  allowsFullSwipeDelete?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  emptySystemImage?: EmptyStateProps["systemImage"];
};

/**
 * Drop-in notes catalog: loading, empty, then the inset grouped list.
 * Hosts supply data and actions. Loading copy, empty chrome, pagination,
 * and stack presence are owned here.
 */
export function NotesCatalog({
  notes,
  onPress,
  onPin,
  onRestore,
  onDelete,
  ready = true,
  navigation,
  onRefresh,
  headerHeight,
  footerHeight,
  pageSize,
  groupPinned,
  allowsFullSwipeDelete,
  emptyTitle,
  emptyDescription,
  emptySystemImage = "waveform",
}: NotesCatalogProps) {
  const { t } = useTranslation();
  const active = useNotesListPresence(navigation, onRefresh);

  if (!ready || !active) {
    return <NotesListLoading />;
  }

  if (notes.length === 0) {
    return (
      <ScrollView modifiers={onRefresh ? [refreshable(onRefresh)] : undefined}>
        <EmptyState
          embedded
          title={emptyTitle ?? t("list.emptyTitle")}
          description={emptyDescription ?? t("list.emptyDescription")}
          systemImage={emptySystemImage}
        />
      </ScrollView>
    );
  }

  return (
    <NotesList
      notes={notes}
      onPress={onPress}
      onPin={onPin}
      onRestore={onRestore}
      onDelete={onDelete}
      onRefresh={onRefresh}
      headerHeight={headerHeight}
      footerHeight={footerHeight}
      pageSize={pageSize}
      groupPinned={groupPinned}
      allowsFullSwipeDelete={allowsFullSwipeDelete}
    />
  );
}
