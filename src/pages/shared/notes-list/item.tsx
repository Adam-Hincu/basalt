import { noteTitle, type NoteSummary } from "@/api/audio";
import {
  color,
  fg,
  fontStyle,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  Image,
  Spacer,
  SwipeActions,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  contentShape,
  frame,
  labelStyle,
  onTapGesture,
  shapes,
  tag,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { memo } from "react";

export type NoteListItemModel = Pick<
  NoteSummary,
  "id" | "emoji" | "title" | "date" | "recording-file-name" | "pinned"
>;

export type NoteListItemProps = {
  note: NoteListItemModel;
  /** Omit to keep the row non-navigable (trash). */
  onPress?: (note: NoteListItemModel) => void;
  onPin?: (id: string) => void;
  onRestore?: (id: string) => void;
  onDelete: (id: string) => void;
  /** When true, a full trailing swipe performs delete. Defaults to true. */
  allowsFullSwipeDelete?: boolean;
};

export const NoteListItem = memo(function NoteListItem({
  note,
  onPress,
  onPin,
  onRestore,
  onDelete,
  allowsFullSwipeDelete = true,
}: NoteListItemProps) {
  const { t } = useTranslation();

  const pressable = onPress != null;

  return (
    <SwipeActions modifiers={[tag(note.id)]}>
      <HStack
        spacing={space.md}
        alignment="center"
        modifiers={[
          frame({ maxWidth: Infinity, alignment: "leading" as const }),
          contentShape(shapes.rectangle()),
          ...(pressable ? [onTapGesture(() => onPress(note))] : []),
        ]}
      >
        <Text modifiers={[fontStyle("title3")]}>{note.emoji}</Text>
        <VStack alignment="leading" spacing={space.xxs}>
          <Text modifiers={[fontStyle("body"), fg.primary]}>
            {noteTitle(note)}
          </Text>
          <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
            {note.date}
          </Text>
        </VStack>
        <Spacer />
        {pressable ? (
          <Image
            systemName="chevron.right"
            color={color.tertiaryLabel}
            modifiers={[fontStyle("footnote", { weight: "semibold" })]}
          />
        ) : null}
      </HStack>

      {onRestore ? (
        <SwipeActions.Actions edge="leading" allowsFullSwipe>
          <Button
            label={t("trash.recover")}
            systemImage="arrow.uturn.backward"
            modifiers={[labelStyle("iconOnly"), tint(color.success)]}
            onPress={() => onRestore(note.id)}
          />
        </SwipeActions.Actions>
      ) : onPin ? (
        <SwipeActions.Actions edge="leading">
          <Button
            label={note.pinned ? t("list.unpin") : t("list.pin")}
            systemImage={note.pinned ? "pin.slash" : "pin"}
            modifiers={[labelStyle("iconOnly"), tint(color.warning)]}
            onPress={() => onPin(note.id)}
          />
        </SwipeActions.Actions>
      ) : null}
      <SwipeActions.Actions
        edge="trailing"
        allowsFullSwipe={allowsFullSwipeDelete}
      >
        <Button
          label={t("list.delete")}
          systemImage="trash"
          role="destructive"
          modifiers={[labelStyle("iconOnly"), tint(color.destructive)]}
          onPress={() => onDelete(note.id)}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
});
