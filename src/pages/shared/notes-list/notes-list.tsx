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
    Section,
    Spacer,
    Text,
} from "@expo/ui/swift-ui";
import {
    accessibilityLabel,
    animation,
    Animation,
    listRowBackground,
    listRowSeparator,
    onAppear,
    progressViewStyle,
    tint,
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
  /** Drafts show how long the recording is instead of a preview. */
  durationMs?: number;
  status?: "generating" | "failed";
};

export type NotesListEmpty = ContentUnavailableProps;

export type NotesListActions = {
  onPin?: (id: string) => void;
  onDelete?: (id: string) => void;
  onRecover?: (id: string) => void;
};

type NotesListProps = NotesListActions & {
  items: readonly NoteListItem[];
  empty: NotesListEmpty;
  trashed?: boolean;
  showDescription?: boolean;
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

/** Identity and order of the rows, ignoring their text. */
function signature(items: readonly NoteListItem[]) {
  return items.map((item) => `${item.id}:${item.pinned ? 1 : 0}`).join(",");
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
  onAppear: onListAppear,
  onPin,
  onDelete,
  onRecover,
}: NotesListProps) {
  const { t, i18n } = useTranslation();
  const router = useRouter();
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE_COUNT);
  const [layoutEpoch, setLayoutEpoch] = useState(0);
  const [emptyRevealed, setEmptyRevealed] = useState(items.length === 0);
  const previousIds = useRef(signature(items));

  // Animate inserts, removals and pin moves, but not in-place text updates.
  useEffect(() => {
    const next = signature(items);
    if (next !== previousIds.current) {
      previousIds.current = next;
      setLayoutEpoch((epoch) => epoch + 1);
    }
  }, [items]);

  const count = items.length;

  // Hold the empty state until the last row's removal animation finishes.
  if (count > 0 && emptyRevealed) setEmptyRevealed(false);
  useEffect(() => {
    if (count > 0) return;
    const timeout = setTimeout(() => setEmptyRevealed(true), EMPTY_REVEAL_MS);
    return () => clearTimeout(timeout);
  }, [count]);
  const showEmpty = count === 0 && emptyRevealed;

  const resolvedItems = useMemo(
    () =>
      items.map((item) => {
        const itemTrashed = isTrashedValue(item, trashed);
        return {
          ...item,
          trashed: itemTrashed,
          pinned: itemTrashed ? false : Boolean(item.pinned),
        };
      }),
    [items, trashed],
  );
  const groups = useMemo(
    () => groupNotesByDate(resolvedItems),
    [resolvedItems],
  );
  const visibleGroups = useMemo(
    () => takeVisibleGroups(groups, visibleCount),
    [groups, visibleCount],
  );
  const hasMore = visibleCount < count;
  const listAnimation = animation(Animation.default, layoutEpoch);
  const appear = onListAppear ? [onAppear(onListAppear)] : [];

  const loadMore = useCallback(() => {
    setVisibleCount((current) =>
      Math.min(current + VISIBLE_PAGE_SIZE, count),
    );
  }, [count]);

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
                durationMs={item.durationMs}
                status={item.status}
                onPress={
                  item.trashed
                    ? undefined
                    : () =>
                        router.push({
                          pathname: "/note/[id]",
                          params: { id: item.id },
                        })
                }
                onPin={() => onPin?.(item.id)}
                onRecover={() => onRecover?.(item.id)}
                onDelete={() => onDelete?.(item.id)}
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
              modifiers={[
                progressViewStyle("circular"),
                tint(color.secondaryLabel),
              ]}
            />
            <Spacer />
          </HStack>
        </Section>
      ) : null}
    </Form>
  );
}

export function NotesList(props: NotesListProps) {
  return (
    <Host style={hostStyle.screen} seedColor={color.tint}>
      <NotesListView {...props} />
    </Host>
  );
}
