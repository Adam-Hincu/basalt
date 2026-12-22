const MS_PER_DAY = 86_400_000;

export type DateGroupKind =
  | { kind: "today" }
  | { kind: "yesterday" }
  | { kind: "previous7Days" }
  | { kind: "previous30Days" }
  | { kind: "month"; year: number; month: number };

export type DateGroupLabels = {
  today: string;
  yesterday: string;
  previous7Days: string;
  previous30Days: string;
};

export type DateGroup<T> = {
  key: string;
  group: DateGroupKind;
  items: T[];
};

type DatedItem = {
  date: string | Date;
};

function toDate(value: string | Date): Date {
  return value instanceof Date ? value : new Date(value);
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function calendarDaysAgo(date: Date, now: Date): number {
  return Math.round(
    (startOfLocalDay(now).getTime() - startOfLocalDay(date).getTime()) /
      MS_PER_DAY,
  );
}

function classifyDate(date: Date, now: Date): DateGroupKind {
  const daysAgo = calendarDaysAgo(date, now);

  if (daysAgo <= 0) return { kind: "today" };
  if (daysAgo === 1) return { kind: "yesterday" };
  if (daysAgo <= 7) return { kind: "previous7Days" };
  if (daysAgo <= 30) return { kind: "previous30Days" };

  return {
    kind: "month",
    year: date.getFullYear(),
    month: date.getMonth(),
  };
}

function groupKey(group: DateGroupKind): string {
  if (group.kind === "month") {
    return `${group.year}-${String(group.month + 1).padStart(2, "0")}`;
  }

  return group.kind;
}

function sortByDateDesc<T extends DatedItem>(items: readonly T[]): T[] {
  return [...items].sort(
    (a, b) => toDate(b.date).getTime() - toDate(a.date).getTime(),
  );
}

export function groupByDate<T extends DatedItem>(
  items: readonly T[],
  now = new Date(),
): DateGroup<T>[] {
  const groups = new Map<string, DateGroup<T>>();
  const order: string[] = [];

  for (const item of sortByDateDesc(items)) {
    const group = classifyDate(toDate(item.date), now);
    const key = groupKey(group);
    const existing = groups.get(key);

    if (existing) {
      existing.items.push(item);
      continue;
    }

    groups.set(key, { key, group, items: [item] });
    order.push(key);
  }

  return order.map((key) => groups.get(key)!);
}

export function formatDateGroupLabel(
  group: DateGroupKind,
  locale: string,
  labels: DateGroupLabels,
  now = new Date(),
): string {
  switch (group.kind) {
    case "today":
      return labels.today;
    case "yesterday":
      return labels.yesterday;
    case "previous7Days":
      return labels.previous7Days;
    case "previous30Days":
      return labels.previous30Days;
    case "month": {
      const date = new Date(group.year, group.month, 1);
      return new Intl.DateTimeFormat(locale, {
        month: "long",
        ...(group.year === now.getFullYear() ? {} : { year: "numeric" }),
      }).format(date);
    }
  }
}
