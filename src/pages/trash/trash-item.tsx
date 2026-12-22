import { color, ellipsis, fg, flexLeading, fontStyle, formRow, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import type { LibraryItem } from "@/library";
import { Button, HStack, Image, SwipeActions, Text, VStack } from "@expo/ui/swift-ui";
import { tint } from "@expo/ui/swift-ui/modifiers";

function formatItemDate(date: Date, locale: string) {
  const isCurrentYear = date.getFullYear() === new Date().getFullYear();
  const datePart = new Intl.DateTimeFormat(locale, {
    month: "short",
    day: "numeric",
    ...(isCurrentYear ? {} : { year: "numeric" }),
  }).format(date);
  const timePart = new Intl.DateTimeFormat(locale, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);

  return `${datePart} ${timePart}`;
}

type TrashItemProps = {
  item: LibraryItem;
  onRecover: () => void;
  onDelete: () => void;
};

/** Swipe right to recover it, left to delete it for good. */
export function TrashItem({ item, onRecover, onDelete }: TrashItemProps) {
  const { t, i18n } = useTranslation();

  return (
    <SwipeActions>
      <VStack alignment="leading" spacing={space.xxs} modifiers={[...formRow]}>
        <Text modifiers={[fontStyle("headline"), fg.primary, ...ellipsis]}>
          {item.title}
        </Text>
        {item.description ? (
          <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...ellipsis]}>
            {item.description}
          </Text>
        ) : null}
        <HStack spacing={space.xs} alignment="center" modifiers={[flexLeading]}>
          <Image
            systemName="clock"
            color={color.secondaryLabel}
            modifiers={[fontStyle("footnote")]}
          />
          <Text modifiers={[fontStyle("footnote"), fg.secondary, ...ellipsis]}>
            {formatItemDate(new Date(item.date), i18n.language)}
          </Text>
        </HStack>
      </VStack>
      <SwipeActions.Actions edge="leading">
        <Button
          label={t("actions.recover")}
          systemImage="arrow.uturn.backward"
          modifiers={[tint(color.success)]}
          onPress={onRecover}
        />
      </SwipeActions.Actions>
      <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
        <Button
          label={t("actions.delete")}
          systemImage="trash"
          role="destructive"
          modifiers={[tint(color.destructive)]}
          onPress={onDelete}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
}
