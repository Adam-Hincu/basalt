import { RecordButton } from "@/components/record-sheet/record-button";
import { Avatar } from "@/components/ui/avatar";
import { color, glassSurface, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { TrashSheet } from "@/pages/trash/trash";
import { Button, Host, HStack, Image, Spacer } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useState } from "react";
import { StyleSheet } from "react-native";

type SidebarBarProps = {
  /** Distance from the bottom edge of the screen. */
  bottom: number;
  /** Distance from the left edge of the screen. */
  left: number;
  onSettings: () => void;
};

/** Settings, trash, and record, floating over the end of the list. */
export function SidebarBar({ bottom, left, onSettings }: SidebarBarProps) {
  const { t } = useTranslation();
  const [trashOpen, setTrashOpen] = useState(false);

  return (
    <Host
      seedColor={color.tint}
      ignoreSafeArea="all"
      style={[styles.bar, { bottom, left }]}
    >
      <HStack spacing={sidebar.barGap}>
        <Button
          onPress={onSettings}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(t("settings.title")),
          ]}
        >
          <HStack
            modifiers={[
              frame({ width: sidebar.control, height: sidebar.control }),
              contentShape(shapes.circle()),
              glassSurface("circle"),
            ]}
          >
            <Avatar size={sidebar.avatar} />
          </HStack>
        </Button>
        <TrashSheet
          isPresented={trashOpen}
          onIsPresentedChange={setTrashOpen}
          anchor={
            <Button
              onPress={() => setTrashOpen(true)}
              modifiers={[
                buttonStyle("plain"),
                accessibilityLabel(t("trash.title")),
              ]}
            >
              <Image
                systemName="trash"
                size={sidebar.icon}
                color={color.label}
                modifiers={[
                  frame({ width: sidebar.control, height: sidebar.control }),
                  contentShape(shapes.circle()),
                  glassSurface("circle"),
                ]}
              />
            </Button>
          }
        />
        <Spacer />
        <RecordButton />
      </HStack>
    </Host>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    right: sidebar.margin,
    height: sidebar.control,
  },
});
