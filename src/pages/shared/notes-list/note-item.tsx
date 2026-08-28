import { color, fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, HStack, Image, SwipeActions, Text, VStack } from "@expo/ui/swift-ui";
import {
  contentShape,
  lineLimit,
  onTapGesture,
  shapes,
  tag,
  tint,
  truncationMode,
} from "@expo/ui/swift-ui/modifiers";

const ellipsis = [flexLeading, lineLimit(1), truncationMode("tail")] as const;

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
          flexLeading,
          ...(onPress
            ? [contentShape(shapes.rectangle()), onTapGesture(onPress)]
            : []),
        ]}
      >
        <Text modifiers={[fontStyle("headline"), fg.primary, ...ellipsis]}>
          {title}
        </Text>
        <Text modifiers={[fontStyle("subheadline"), fg.secondary, ...ellipsis]}>
          {preview}
        </Text>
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
      <SwipeActions.Actions edge="leading">
        {trashed ? (
          <Button
            label={t("actions.recover")}
            systemImage="arrow.uturn.backward"
            modifiers={[tint(color.success)]}
            onPress={() => onRecover?.()}
          />
        ) : (
          <Button
            label={pinned ? t("actions.unpin") : t("actions.pin")}
            systemImage={pinned ? "pin.slash" : "pin"}
            onPress={() => onPin?.()}
          />
        )}
      </SwipeActions.Actions>
      <SwipeActions.Actions
        edge="trailing"
        allowsFullSwipe={!trashed}
      >
        <Button
          label={t("actions.delete")}
          systemImage="trash"
          role="destructive"
          modifiers={[tint(color.destructive)]}
          onPress={() => onDelete?.()}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
}
