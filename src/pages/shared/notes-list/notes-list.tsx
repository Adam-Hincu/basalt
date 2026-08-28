import { brandTint, color, fontStyle, hostStyle, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  ContentUnavailableView,
  Form,
  Host,
  HStack,
  Image,
  ProgressView,
  Section,
  Spacer,
  Text,
  type ContentUnavailableViewProps,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  listRowBackground,
  listRowSeparator,
  onAppear,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import { useCallback, useEffect, useMemo, useState } from "react";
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
};

export type NotesListEmpty = {
  title: string;
  description: string;
  systemImage: NonNullable<ContentUnavailableViewProps["systemImage"]>;
};

type NotesListProps = {
  items: readonly NoteListItem[];
  empty: NotesListEmpty;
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

const VISIBLE_PAGE_SIZE = 20;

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

export function NotesList({ items, empty }: NotesListProps) {
  const { t, i18n } = useTranslation();
  const [visibleCount, setVisibleCount] = useState(VISIBLE_PAGE_SIZE);
  const [pinnedIds, setPinnedIds] = useState(
    () => new Set(items.filter((item) => item.pinned).map((item) => item.id)),
  );

  useEffect(() => {
    setVisibleCount(VISIBLE_PAGE_SIZE);
  }, [items]);

  const resolvedItems = useMemo(
    () =>
      items.map((item) => ({
        ...item,
        pinned: pinnedIds.has(item.id),
      })),
    [items, pinnedIds],
  );
  const groups = useMemo(
    () => groupNotesByDate(resolvedItems),
    [resolvedItems],
  );
  const visibleGroups = useMemo(
    () => takeVisibleGroups(groups, visibleCount),
    [groups, visibleCount],
  );
  const hasMore = visibleCount < items.length;
  const loadMore = useCallback(() => {
    setVisibleCount((count) =>
      Math.min(count + VISIBLE_PAGE_SIZE, items.length),
    );
  }, [items.length]);
  const togglePin = useCallback((id: string) => {
    setPinnedIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);
  const labels = {
    pinned: t("notesList.pinned"),
    today: t("notesList.today"),
    yesterday: t("notesList.yesterday"),
    previous7Days: t("notesList.previous7Days"),
    previous30Days: t("notesList.previous30Days"),
  };

  return (
    <Host style={hostStyle.screen} seedColor={color.tint}>
      {items.length === 0 ? (
        <ContentUnavailableView
          title={empty.title}
          systemImage={empty.systemImage}
          description={empty.description}
        />
      ) : (
        <Form>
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
              >
                {group.items.map((item) => (
                  <NoteItem
                    key={item.id}
                    title={item.title}
                    description={item.description}
                    date={
                      item.date instanceof Date
                        ? item.date
                        : new Date(item.date)
                    }
                    pinned={item.pinned}
                    onPin={() => togglePin(item.id)}
                  />
                ))}
              </Section>
            );
          })}
          {hasMore ? (
            <Section>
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
                  modifiers={[progressViewStyle("circular"), brandTint]}
                />
                <Spacer />
              </HStack>
            </Section>
          ) : null}
        </Form>
      )}
    </Host>
  );
}
