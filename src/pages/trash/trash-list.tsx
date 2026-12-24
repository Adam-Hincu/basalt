import { ContentUnavailable } from "@/components/ui/empty-state";
import { useTranslation } from "@/i18n";
import { useItemActions, useLibraryItems } from "@/library";
import { Form, Section } from "@expo/ui/swift-ui";
import { animation, Animation } from "@expo/ui/swift-ui/modifiers";
import { useMemo } from "react";

import { formatDateGroupLabel, groupByDate } from "./group-by-date";
import { TrashItem } from "./trash-item";

/** Everything in the trash, by date. */
export function TrashList() {
  const { t, i18n } = useTranslation();
  const items = useLibraryItems();
  const actions = useItemActions();
  const trashed = useMemo(() => items.filter((item) => item.trashed), [items]);
  const groups = useMemo(() => groupByDate(trashed), [trashed]);

  if (trashed.length === 0) {
    return (
      <ContentUnavailable
        title={t("trash.empty.title")}
        description={t("trash.empty.description")}
        systemImage="trash"
      />
    );
  }

  const labels = {
    today: t("trash.today"),
    yesterday: t("trash.yesterday"),
    previous7Days: t("trash.previous7Days"),
    previous30Days: t("trash.previous30Days"),
  };

  return (
    <Form modifiers={[animation(Animation.default, trashed.length)]}>
      {groups.map(({ key, group, items: grouped }) => (
        <Section
          key={key}
          title={formatDateGroupLabel(group, i18n.language, labels)}
        >
          {grouped.map((item) => (
            <TrashItem
              key={item.id}
              item={item}
              onRecover={() => actions.recover(item)}
              onDelete={() => actions.delete(item)}
            />
          ))}
        </Section>
      ))}
    </Form>
  );
}
