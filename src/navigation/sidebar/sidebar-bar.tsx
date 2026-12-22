import {
  color,
  fg,
  fontStyle,
  glassSurface,
  sidebar,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Host, HStack, Image, Text } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  frame,
  padding,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { StyleSheet } from "react-native";

const circle = [
  frame({ width: sidebar.control, height: sidebar.control }),
  contentShape(shapes.circle()),
] as const;

type SidebarBarProps = {
  /** Distance from the bottom edge of the screen. */
  bottom: number;
  onSettings: () => void;
  onRecord: () => void;
};

/** Settings, search, and record, floating over the end of the list. */
export function SidebarBar({ bottom, onSettings, onRecord }: SidebarBarProps) {
  const { t } = useTranslation();

  return (
    <Host
      seedColor={color.tint}
      ignoreSafeArea="all"
      style={[styles.bar, { bottom }]}
    >
      <HStack spacing={sidebar.barGap}>
        <Button
          onPress={onSettings}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(t("settings.title")),
          ]}
        >
          <Image
            systemName="gearshape"
            size={sidebar.icon}
            color={color.label}
            modifiers={[...circle, glassSurface("circle")]}
          />
        </Button>
        {/* Looks like a field, but search does not exist yet. */}
        <Button onPress={() => {}} modifiers={[buttonStyle("plain")]}>
          <Text
            modifiers={[
              fontStyle("body"),
              fg.secondary,
              padding({ horizontal: sidebar.searchPadding }),
              frame({
                minWidth: 0,
                maxWidth: Infinity,
                minHeight: sidebar.control,
                maxHeight: sidebar.control,
                alignment: "leading",
              }),
              contentShape(shapes.capsule()),
              glassSurface("capsule"),
            ]}
          >
            {t("sidebar.search")}
          </Text>
        </Button>
        <Button
          onPress={onRecord}
          modifiers={[
            buttonStyle("plain"),
            accessibilityLabel(t("sidebar.record")),
          ]}
        >
          <Image
            systemName="mic.fill"
            size={sidebar.icon}
            color={color.background}
            modifiers={[...circle, background(color.label, shapes.circle())]}
          />
        </Button>
      </HStack>
    </Host>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: sidebar.margin,
    right: sidebar.margin,
    height: sidebar.control,
  },
});
