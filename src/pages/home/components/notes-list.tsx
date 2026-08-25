import { NOTES_LIST_PAGE_SIZE, type NoteSummary } from "@/api/audio";
import { EmptyState, type EmptyStateProps } from "@/components/empty-state";
import { recordButtonClearance } from "@/components/record/record-button";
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
  scrollContentBackground,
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
  /** When false, omits the home record-button spacer. Defaults to true. */
  showRecordClearance?: boolean;
  /** Fill the parent — used when the list sits in the trash sheet. */
  fillContainer?: boolean;
  onOpenNote?: (id: string, emoji: string) => void;
};

export function HomeNotesList({
  notes,
  onRefresh,
  onPin,
  onDelete,
  showRecordClearance = true,
  fillContainer = false,
  onOpenNote,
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
      if (onOpenNote) {
        onOpenNote(id, emoji);
        return;
      }

      router.push({
        pathname: "/note/[id]",
        params: { id, emoji },
      });
    },
    [onOpenNote, router],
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
        ...(fillContainer
          ? [
              frame({ maxWidth: Infinity, maxHeight: Infinity }),
              scrollContentBackground("hidden"),
            ]
          : []),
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
      {showRecordClearance ? (
        <Rectangle
          modifiers={[
            frame({ height: recordButtonClearance, maxWidth: Infinity }),
            opacity(0),
            listRowSeparator("hidden"),
            listRowBackground(color.groupedBackground),
            listRowInsets({ top: 0, leading: 0, bottom: 0, trailing: 0 }),
          ]}
        />
      ) : null}
    </List>
  );
}

export type NotesCatalogProps = {
  notes: readonly NoteSummary[];
  ready: boolean;
  onRefresh: () => Promise<void>;
  onPin: (id: string) => void;
  onDelete: (id: string) => void;
  emptyTitle: string;
  emptyDescription: string;
  emptySystemImage: EmptyStateProps["systemImage"];
  loadingLabel: string;
  showRecordClearance?: boolean;
  fillContainer?: boolean;
  onOpenNote?: (id: string, emoji: string) => void;
};

/** Shared home/trash catalog: spinner, empty state, then the notes list. */
export function NotesCatalog({
  notes,
  ready,
  onRefresh,
  onPin,
  onDelete,
  emptyTitle,
  emptyDescription,
  emptySystemImage,
  loadingLabel,
  showRecordClearance = true,
  fillContainer = false,
  onOpenNote,
}: NotesCatalogProps) {
  if (!ready) {
    return (
      <ProgressView
        modifiers={[
          progressViewStyle("circular"),
          frame({
            maxWidth: Infinity,
            maxHeight: Infinity,
            alignment: "center",
          }),
          accessibilityLabel(loadingLabel),
        ]}
      />
    );
  }

  if (notes.length === 0) {
    return (
      <ScrollView
        modifiers={[
          refreshable(onRefresh),
          ...(fillContainer
            ? [
                frame({ maxWidth: Infinity, maxHeight: Infinity }),
                scrollContentBackground("hidden"),
              ]
            : []),
        ]}
      >
        <EmptyState
          embedded
          title={emptyTitle}
          description={emptyDescription}
          systemImage={emptySystemImage}
        />
      </ScrollView>
    );
  }

  return (
    <HomeNotesList
      notes={notes}
      onRefresh={onRefresh}
      onPin={onPin}
      onDelete={onDelete}
      showRecordClearance={showRecordClearance}
      fillContainer={fillContainer}
      onOpenNote={onOpenNote}
    />
  );
}
