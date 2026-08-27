import { brandTint, color, hostStyle, pad } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  ContentUnavailableView,
  Form,
  Host,
  HStack,
  ProgressView,
  Section,
  Spacer,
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

  useEffect(() => {
    setVisibleCount(VISIBLE_PAGE_SIZE);
  }, [items]);

  const groups = useMemo(() => groupNotesByDate(items), [items]);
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
  const labels = {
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
          {visibleGroups.map((group) => (
            <Section
              key={group.key}
              title={formatDateGroupLabel(group.group, i18n.language, labels)}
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
                />
              ))}
            </Section>
          ))}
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
