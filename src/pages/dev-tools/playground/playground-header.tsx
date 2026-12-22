import { color, glassSurface, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Host, HStack, Image, Spacer } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";
import { StyleSheet } from "react-native";

function HeaderButton({
  label,
  systemImage,
  onPress,
}: {
  label: string;
  systemImage: ComponentProps<typeof Image>["systemName"];
  onPress: () => void;
}) {
  return (
    <Button
      onPress={onPress}
      modifiers={[buttonStyle("plain"), accessibilityLabel(label)]}
    >
      <Image
        systemName={systemImage}
        size={sidebar.icon}
        color={color.label}
        modifiers={[
          frame({ width: sidebar.titleHeight, height: sidebar.titleHeight }),
          contentShape(shapes.circle()),
          glassSurface("circle"),
        ]}
      />
    </Button>
  );
}

type PlaygroundHeaderProps = {
  top: number;
  onMenu: () => void;
  onClose: () => void;
};

/** Sidebar and close buttons, level with the sidebar's title. */
export function PlaygroundHeader({
  top,
  onMenu,
  onClose,
}: PlaygroundHeaderProps) {
  const { t } = useTranslation();

  return (
    <Host
      seedColor={color.tint}
      ignoreSafeArea="all"
      style={[styles.header, { top }]}
    >
      <HStack>
        <HeaderButton
          label={t("sidebar.open")}
          systemImage="line.3.horizontal"
          onPress={onMenu}
        />
        <Spacer />
        <HeaderButton
          label={t("actions.close")}
          systemImage="xmark"
          onPress={onClose}
        />
      </HStack>
    </Host>
  );
}

const styles = StyleSheet.create({
  header: {
    position: "absolute",
    left: sidebar.barGap,
    right: sidebar.barGap,
    height: sidebar.titleHeight,
    zIndex: 1,
  },
});
