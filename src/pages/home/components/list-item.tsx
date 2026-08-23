import {
    color,
    fg,
    flexLeading,
    fontStyle,
    space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
    Button,
    HStack,
    Image,
    SwipeActions,
    Text,
    VStack,
} from "@expo/ui/swift-ui";
import { labelStyle } from "@expo/ui/swift-ui/modifiers";

export type HomeListItemProps = {
  onDelete: () => void;
};

export function HomeListItem({ onDelete }: HomeListItemProps) {
  const { t } = useTranslation();

  return (
    <SwipeActions>
      <HStack spacing={space.md} alignment="center">
        <Text modifiers={[fontStyle("title3")]}>
          {t("home.placeholderNote.emoji")}
        </Text>
        <VStack
          alignment="leading"
          spacing={space.xxs}
          modifiers={[flexLeading]}
        >
          <Text modifiers={[fontStyle("body"), fg.primary]}>
            {t("home.placeholderNote.title")}
          </Text>
          <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
            {t("home.placeholderNote.date")}
          </Text>
        </VStack>
        <Image
          systemName="chevron.right"
          color={color.tertiaryLabel}
          modifiers={[fontStyle("footnote", { weight: "semibold" })]}
        />
      </HStack>

      <SwipeActions.Actions edge="trailing">
        <Button
          label={t("home.delete")}
          systemImage="trash"
          role="destructive"
          modifiers={[labelStyle("iconOnly")]}
          onPress={onDelete}
        />
      </SwipeActions.Actions>
    </SwipeActions>
  );
}
