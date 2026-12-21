import {
    ContentUnavailable,
    EmptyState,
    type ContentUnavailableProps,
} from "@/components/ui/empty-state";
import { color, fontStyle, hostStyle, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    Form,
    Host,
    HStack,
    Image,
    ProgressView,
    Rectangle,
    Section,
    Spacer,
    Text,
} from "@expo/ui/swift-ui";
import {
    accessibilityHidden,
    accessibilityLabel,
    animation,
    Animation,
    frame,
    listRowBackground,
    listRowSeparator,
    onAppear,
    opacity,
    progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    formatDateGroupLabel,
    groupNotesByDate,
    type NotesDateGroup,
} from "./group-notes-by-date";
import { NoteItem } from "./note-item";

export type NoteListItem = {
  id: string;
  title: string;
  description?: string;
  date: string | Date;
  pinned?: boolean;
  trashed?: boolean;
};

export type NotesListEmpty = ContentUnavailableProps;

type NotesListProps = {
  items: readonly NoteListItem[];
  empty: NotesListEmpty;
  trashed?: boolean;
  showDescription?: boolean;
  /** Detail route a row opens. Trashed rows do not open. */
  detail?: "/note/[id]" | "/drafts/[id]";
  /** Room below the last row, so a floating button never covers it. */
  bottomInset?: number;
  onAppear?: () => void;
};

function PinnedSectionHeader({ title }: { title: string }) {
  return (
    <HStack spacing={space.xs} alignment="center">
      <Image
        systemName="pin.fill"
        color={color.secondaryLabel}
        modifiers={[fontStyle("footnote")]}
      />
      <Text>{title}</Text>
    </HStack>
  );
}

const INITIAL_VISIBLE_COUNT = 10;
const VISIBLE_PAGE_SIZE = 20;
/** Matches SwiftUI's default list insert/delete duration so the empty state waits for the last row. */
const EMPTY_REVEAL_MS = 350;

function takeVisibleGroups<T>(
  groups: NotesDateGroup<T>[],
  visibleCount: number,
): NotesDateGroup<T>[] {
  let remaining = visibleCount;
  const visible: NotesDateGroup<T>[] = [];

  for (const group of groups) {
    if (remaining <= 0) break;
    const items = group.items.slice(0, remaining);
    remaining -= items.length;
    visible.push({ ...group, items });
  }

  return visible;
}

function isPinnedValue(
  item: NoteListItem,
  pinOverrides: ReadonlyMap<string, boolean>,
) {
  return pinOverrides.get(item.id) ?? Boolean(item.pinned);
}

function isTrashedValue(item: NoteListItem, listTrashed: boolean) {
  return listTrashed || Boolean(item.trashed);
}

/** List body without `Host` — use inside an existing Host or a sheet. */
export function NotesListView({
  items,
  empty,
  trashed = false,
  showDescription = true,
  detail = "/note/[id]",
  bottomInset = 0,
  onAppear: onListAppear,
}: NotesListProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [deletedIds, setDeletedIds] = useState(() => new Set<string>());
  const [pinOverrides, setPinOverrides] = useState(
    () => new Map<string, boolean>(),
  );
  const [layoutEpoch, setLayoutEpoch] = useState(0);
  const [showEmpty, setShowEmpty] = useState(items.length === 0);
  const deletedIdsRef = useRef(deletedIds);
  const pinOverridesRef = useRef(pinOverrides);
  deletedIdsRef.current = deletedIds;
  pinOverridesRef.current = pinOverrides;

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE_COUNT);
  }, [items]);

  const remainingItems = useMemo(
    () => items.filter((item) => !deletedIds.has(item.id)),
    [items, deletedIds],
  );
  const remainingCount = remainingItems.length;

  useEffect(() => {
    if (remainingCount > 0) {
      setShowEmpty(false);
      return;
    }

    if (items.length === 0) {
      setShowEmpty(true);
      return;
    }

    const timeout = setTimeout(() => setShowEmpty(true), EMPTY_REVEAL_MS);
    return () => clearTimeout(timeout);
  }, [items.length, remainingCount]);

  const resolvedItems = useMemo(
    () =>
      remainingItems.map((item) => {
        const itemTrashed = isTrashedValue(item, trashed);
        return {
          ...item,
          trashed: itemTrashed,
          pinned: itemTrashed ? false : isPinnedValue(item, pinOverrides),
        };
      }),
    [remainingItems, pinOverrides, trashed],
  );
  const groups = useMemo(
    () => groupNotesByDate(resolvedItems),
    [resolvedItems],
  );
  const visibleGroups = useMemo(
    () => takeVisibleGroups(groups, visibleCount),
    [groups, visibleCount],
  );
  const hasMore = visibleCount < remainingCount;
  const listAnimation = animation(Animation.default, layoutEpoch);
  const appear = onListAppear ? [onAppear(onListAppear)] : [];

  const loadMore = useCallback(() => {
    setVisibleCount((count) =>
      Math.min(count + VISIBLE_PAGE_SIZE, remainingCount),
    );
  }, [remainingCount]);

  const togglePin = useCallback(
    (id: string) => {
      if (deletedIdsRef.current.has(id)) return;
      const item = items.find((entry) => entry.id === id);
      if (!item || isTrashedValue(item, trashed)) return;

      const nextPinned = !isPinnedValue(item, pinOverridesRef.current);
      const nextOverrides = new Map(pinOverridesRef.current);
      if (nextPinned === Boolean(item.pinned)) nextOverrides.delete(id);
      else nextOverrides.set(id, nextPinned);

      pinOverridesRef.current = nextOverrides;
      setLayoutEpoch((epoch) => epoch + 1);
      setPinOverrides(nextOverrides);
    },
    [items, trashed],
  );

  const removeNote = useCallback(
    (id: string) => {
      if (deletedIdsRef.current.has(id)) return;
      if (!items.some((item) => item.id === id)) return;

      const nextDeleted = new Set(deletedIdsRef.current);
      nextDeleted.add(id);
      deletedIdsRef.current = nextDeleted;

      const nextOverrides = new Map(pinOverridesRef.current);
      nextOverrides.delete(id);
      pinOverridesRef.current = nextOverrides;

      setLayoutEpoch((epoch) => epoch + 1);
      setDeletedIds(nextDeleted);
      setPinOverrides(nextOverrides);
    },
    [items],
  );

  const labels = {
    pinned: t("notesList.pinned"),
    today: t("notesList.today"),
    yesterday: t("notesList.yesterday"),
    previous7Days: t("notesList.previous7Days"),
    previous30Days: t("notesList.previous30Days"),
  };

  return showEmpty ? (
    <EmptyState modifiers={appear}>
      <ContentUnavailable
        title={empty.title}
        systemImage={empty.systemImage}
        description={empty.description}
      />
    </EmptyState>
  ) : (
    <Form modifiers={[listAnimation, ...appear]}>
      {visibleGroups.map((group) => {
        const title = formatDateGroupLabel(
          group.group,
          i18n.language,
          labels,
        );
        const isPinned = group.group.kind === "pinned";

        return (
          <Section
            key={group.key}
            title={isPinned ? undefined : title}
            header={
              isPinned ? <PinnedSectionHeader title={title} /> : undefined
            }
            modifiers={[listAnimation]}
          >
            {group.items.map((item) => (
              <NoteItem
                key={item.id}
                id={item.id}
                title={item.title}
                description={item.description}
                showDescription={showDescription}
                date={
                  item.date instanceof Date
                    ? item.date
                    : new Date(item.date)
                }
                pinned={item.pinned}
                trashed={item.trashed}
                onPress={
                  item.trashed
                    ? undefined
                    : () =>
                        router.push({
                          pathname: detail,
                          params: { id: item.id },
                        })
                }
                onPin={() => togglePin(item.id)}
                onRecover={() => removeNote(item.id)}
                onDelete={() => removeNote(item.id)}
              />
            ))}
          </Section>
        );
      })}
      {hasMore ? (
        <Section key="loading">
          <HStack
            modifiers={[
              listRowBackground(color.groupedBackground),
              listRowSeparator("hidden"),
              pad.y("md"),
              onAppear(loadMore),
              accessibilityLabel(t("notesList.loading")),
            ]}
          >
            <Spacer />
            <ProgressView
              modifiers={[progressViewStyle("circular")]}
            />
            <Spacer />
          </HStack>
        </Section>
      ) : null}
      {bottomInset > 0 ? (
        <Section key="bottom-inset">
          <Rectangle
            modifiers={[
              frame({ height: bottomInset }),
              opacity(0),
              accessibilityHidden(true),
              listRowBackground(color.groupedBackground),
              listRowSeparator("hidden"),
            ]}
          />
        </Section>
      ) : null}
    </Form>
  );
}

export function NotesList(props: NotesListProps) {
  return (
    // No `seedColor`: the loading spinner would inherit it.
    <Host style={hostStyle.screen}>
      <NotesListView {...props} />
    </Host>
  );
}
