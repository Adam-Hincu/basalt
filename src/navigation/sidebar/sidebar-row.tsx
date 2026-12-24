import { Spinner } from "@/components/ui/spinner";
import {
  color,
  ellipsis,
  fg,
  fontStyle,
  sidebar,
  squircle,
} from "@/constants/tokens";
import { useGenerationBadge } from "@/generation";
import { useTranslation } from "@/i18n";
import { useItemActions, type LibraryItem } from "@/library";
import {
  Button,
  ContextMenu,
  Divider,
  HStack,
  Image,
  Text,
} from "@expo/ui/swift-ui";
import {
  accessibilityAddTraits,
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  frame,
  padding,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import { memo } from "react";
import { Alert, Share } from "react-native";

const shape = squircle("row");

const titleStyle = [fontStyle("body"), fg.primary, ...ellipsis];

const row = [
  padding({ horizontal: sidebar.rowInset }),
  frame({ minHeight: sidebar.row }),
] as const;

/** The whole row takes touches, and lifts with round corners for its menu. */
const touchArea = contentShape(shape, ["interaction", "contextMenuPreview"]);

const restingRow = [...row, touchArea];
const activeRow = [...row, background(sidebar.activeFill, shape), touchArea];

const restingButton = [buttonStyle("plain")];
const activeButton = [
  buttonStyle("plain"),
  accessibilityAddTraits(["isSelected"]),
];

type SidebarRowProps = {
  item: LibraryItem;
  /** It is on the main screen. */
  active: boolean;
  onOpen: (id: string) => void;
};

/** A note or recording. Tap to open it, hold for everything else. */
export const SidebarRow = memo(function SidebarRow({
  item,
  active,
  onOpen,
}: SidebarRowProps) {
  const { t } = useTranslation();
  const { id, title, description, pinned } = item;
  const badge = useGenerationBadge(id);
  const actions = useItemActions();

  const rename = () => {
    Alert.prompt(
      t("actions.rename"),
      undefined,
      [
        { text: t("actions.cancel"), style: "cancel" },
        {
          text: t("actions.save"),
          onPress: (value?: string) => {
            const next = value?.trim();
            if (next) actions.rename(item, next);
          },
        },
      ],
      "plain-text",
      title,
    );
  };

  const share = () => {
    void Share.share({
      message: description ? `${title}\n${description}` : title,
    });
  };

  return (
    <ContextMenu>
      <ContextMenu.Trigger>
        <Button
          onPress={() => onOpen(id)}
          modifiers={active ? activeButton : restingButton}
        >
          <HStack
            spacing={sidebar.badgeGap}
            modifiers={active ? activeRow : restingRow}
          >
            <Text modifiers={titleStyle}>{title}</Text>
            {badge === "running" ? (
              <Spinner label={t("sidebar.generating")} />
            ) : badge === "failed" ? (
              <Image
                systemName="exclamationmark.triangle"
                size={sidebar.badge}
                color={color.destructive}
                modifiers={[accessibilityLabel(t("sidebar.failed"))]}
              />
            ) : null}
          </HStack>
        </Button>
      </ContextMenu.Trigger>
      <ContextMenu.Items>
        <Button
          label={pinned ? t("actions.unpin") : t("actions.pin")}
          systemImage={pinned ? "pin.slash" : "pin"}
          onPress={() => actions.setPinned(item, !pinned)}
        />
        <Divider />
        <Button
          label={t("actions.rename")}
          systemImage="pencil"
          onPress={rename}
        />
        <Button
          label={t("actions.share")}
          systemImage="square.and.arrow.up"
          onPress={share}
        />
        <Divider />
        <Button
          label={t("actions.delete")}
          systemImage="trash"
          role="destructive"
          // The role only colors the text once the menu has a tint.
          modifiers={[tint(color.destructive)]}
          onPress={() => actions.trash(item)}
        />
      </ContextMenu.Items>
    </ContextMenu>
  );
});
