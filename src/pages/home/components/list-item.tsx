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

export type HomeListItemProps = {
  note: Pick<Note, "id" | "emoji" | "title" | "date" | "recording-file-name">;
  onPress: () => void;
  onDelete: () => void;
};

export function HomeListItem({ note, onPress, onDelete }: HomeListItemProps) {
  const { t } = useTranslation();

  return (
    <SwipeActions>
      <HStack
        spacing={space.md}
        alignment="center"
        modifiers={[
          tag(note.id),
          frame({ maxWidth: Infinity, alignment: "leading" }),
          contentShape(shapes.rectangle()),
          onTapGesture(onPress),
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

      <SwipeActions.Actions edge="trailing" allowsFullSwipe={false}>
        <Button
          label={t("home.delete")}
          systemImage="trash"
          modifiers={[labelStyle("iconOnly"), tint(color.destructive)]}
          onPress={onDelete}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
}
