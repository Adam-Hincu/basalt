import {
  color,
  fg,
  fontStyle,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { noteTitle, type Note } from "@/pages/note/types";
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

export type HomeListItemProps = {
  note: Pick<
    Note,
    "id" | "emoji" | "title" | "date" | "recording-file-name" | "pinned"
  >;
  onPress: (id: string, emoji: string) => void;
  onPin: (id: string) => void;
  onDelete: (id: string) => void;
};

export const HomeListItem = memo(function HomeListItem({
  note,
  onPress,
  onPin,
  onDelete,
}: HomeListItemProps) {
  const { t } = useTranslation();

  return (
    <SwipeActions modifiers={[tag(note.id)]}>
      <HStack
        spacing={space.md}
        alignment="center"
        modifiers={[
          frame({ maxWidth: Infinity, alignment: "leading" as const }),
          contentShape(shapes.rectangle()),
          onTapGesture(() => onPress(note.id, note.emoji)),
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
        <Image
          systemName="chevron.right"
          color={color.tertiaryLabel}
          modifiers={[fontStyle("footnote", { weight: "semibold" })]}
        />
      </HStack>

      <SwipeActions.Actions edge="leading">
        <Button
          label={note.pinned ? t("home.unpin") : t("home.pin")}
          systemImage={note.pinned ? "pin.slash" : "pin"}
          modifiers={[labelStyle("iconOnly"), tint(color.warning)]}
          onPress={() => onPin(note.id)}
        />
      </SwipeActions.Actions>
      <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
        <Button
          label={t("home.delete")}
          systemImage="trash"
          modifiers={[labelStyle("iconOnly"), tint(color.destructive)]}
          onPress={() => onDelete(note.id)}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
});
