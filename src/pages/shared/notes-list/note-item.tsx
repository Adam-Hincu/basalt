import { color, ellipsis, fg, flexLeading, fontStyle, formRow, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, HStack, Image, SwipeActions, Text, VStack } from "@expo/ui/swift-ui";
import {
  onTapGesture,
  tag,
  tint,
} from "@expo/ui/swift-ui/modifiers";

function formatNoteDate(date: Date, locale: string) {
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

type NoteItemProps = {
  id: string;
  title: string;
  description?: string;
  date: Date;
  pinned?: boolean;
  trashed?: boolean;
  showDescription?: boolean;
  onPress?: () => void;
  onPin?: () => void;
  onRecover?: () => void;
  onDelete?: () => void;
};

export function NoteItem({
  id,
  title,
  description,
  date,
  pinned = false,
  trashed = false,
  showDescription = true,
  onPress,
  onPin,
  onRecover,
  onDelete,
}: NoteItemProps) {
  const { t, i18n } = useTranslation();
  const preview = description?.trim() || t("noteItem.emptyDescription");

  return (
    <SwipeActions modifiers={[tag(id)]}>
      <VStack
        alignment="leading"
        spacing={space.xxs}
        modifiers={[
          ...formRow,
          ...(onPress ? [onTapGesture(onPress)] : []),
        ]}
      >
        <Text modifiers={[fontStyle("headline"), fg.primary, ...ellipsis]}>
          {title}
        </Text>
        {showDescription ? (
          <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...ellipsis]}>
            {preview}
          </Text>
        ) : null}
        <HStack spacing={space.xs} alignment="center" modifiers={[flexLeading]}>
          <Image
            systemName="clock"
            color={color.secondaryLabel}
            modifiers={[fontStyle("footnote")]}
          />
          <Text modifiers={[fontStyle("footnote"), fg.secondary, ...ellipsis]}>
            {formatNoteDate(date, i18n.language)}
          </Text>
        </HStack>
      </VStack>
      {/* A drag to the right belongs to the sidebar, except in the trash, which
          has none behind it. */}
      {trashed ? (
        <SwipeActions.Actions edge="leading">
          <Button
            label={t("actions.recover")}
            systemImage="arrow.uturn.backward"
            modifiers={[tint(color.success)]}
            onPress={() => onRecover?.()}
          />
        </SwipeActions.Actions>
      ) : null}
      <SwipeActions.Actions edge="trailing" allowsFullSwipe={!trashed}>
        <Button
          label={t("actions.delete")}
          systemImage="trash"
          role="destructive"
          modifiers={[tint(color.destructive)]}
          onPress={() => onDelete?.()}
        />
        {trashed ? null : (
          <Button
            label={pinned ? t("actions.unpin") : t("actions.pin")}
            systemImage={pinned ? "pin.slash" : "pin"}
            modifiers={[tint(color.tint)]}
            onPress={() => onPin?.()}
          />
        )}
      </SwipeActions.Actions>
    </SwipeActions>
  );
}
