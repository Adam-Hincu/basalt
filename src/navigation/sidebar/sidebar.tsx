import { useOpenRecordSheet } from "@/components/record-sheet/record-sheet";
import { color, fg, fontStyle, hostStyle, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import { Host, ScrollView, Text, VStack } from "@expo/ui/swift-ui";
import { frame, padding } from "@expo/ui/swift-ui/modifiers";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useDrawerProgress } from "expo-router/drawer";
import { StyleSheet, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProgressiveBlur } from "../../../modules/progressive-blur";
import { SidebarBar } from "./sidebar-bar";
import { SidebarSection } from "./sidebar-section";

const logo = require("@/assets/splash-screen/basalt-dark.png");

export type SidebarList = "notes" | "drafts";

type SidebarProps = {
  onClose: () => void;
  /** A section title was tapped. The sidebar closes by itself. */
  onOpenList: (list: SidebarList) => void;
};

/**
 * Sidebar content: Basalt at the top, notes and recordings in one scrolling
 * list, and settings, search, and record floating at the bottom.
 *
 * It stays in place behind the screen, growing and fading in as the screen
 * slides off it. The fade is a cover rather than `opacity`: Liquid Glass stops
 * rendering inside a translucent parent.
 *
 * The hosts ignore the safe area and the insets are applied here instead, so
 * the growing does not move them.
 */
export function Sidebar({ onClose, onOpenList }: SidebarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const openRecordSheet = useOpenRecordSheet();
  const insets = useSafeAreaInsets();
  const progress = useDrawerProgress();

  const growStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(progress.get(), [0, 1], [sidebar.restScale, 1]) },
    ],
  }));
  const coverStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.get(),
      [0, sidebar.visibleAt],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));

  const headerHeight = insets.top + sidebar.headerHeight;
  const barBottom = Math.max(
    sidebar.minPaddingBottom,
    insets.bottom - sidebar.bottomOverlap,
  );
  const barHeight = barBottom + sidebar.control;

  const openNote = (id: string) => {
    onClose();
    router.push({ pathname: "/note/[id]", params: { id } });
  };

  return (
    <Animated.View style={[styles.root, growStyle]}>
      <Host
        style={hostStyle.screen}
        seedColor={color.tint}
        ignoreSafeArea="all"
      >
        <ScrollView showsIndicators={false}>
          <VStack
            alignment="leading"
            spacing={sidebar.sectionGap}
            modifiers={[
              frame({ minWidth: 0, maxWidth: Infinity, alignment: "leading" }),
              padding({
                top: headerHeight,
                bottom: barHeight + sidebar.sectionGap,
                horizontal: sidebar.margin,
              }),
            ]}
          >
            <SidebarSection
              title={t("sidebar.notes")}
              empty={t("notes.empty.title")}
              items={notes}
              initialCount={sidebar.initialNotes}
              onPressTitle={() => {
                onOpenList("notes");
                onClose();
              }}
              onPressItem={openNote}
            />
            <SidebarSection
              title={t("sidebar.recordings")}
              empty={t("sidebar.noRecordings")}
              items={drafts}
              initialCount={sidebar.initialRecordings}
              systemImage="waveform"
              onPressTitle={() => {
                onOpenList("drafts");
                onClose();
              }}
              onPressItem={openNote}
            />
          </VStack>
        </ScrollView>
      </Host>

      <ProgressiveBlur
        edge="top"
        tint={sidebar.background}
        style={[styles.top, { height: headerHeight + sidebar.blurReach }]}
      />
      <ProgressiveBlur
        tint={sidebar.background}
        style={[styles.bottom, { height: barHeight + sidebar.blurRise }]}
      />

      <View pointerEvents="none" style={[styles.header, { top: insets.top }]}>
        <Image
          source={logo}
          contentFit="contain"
          style={styles.logo}
        />
        <Host matchContents ignoreSafeArea="all">
          <Text
            modifiers={[fontStyle("title2", { weight: "semibold" }), fg.primary]}
          >
            {t("sidebar.title")}
          </Text>
        </Host>
      </View>

      <SidebarBar
        bottom={barBottom}
        onSettings={() => {
          onClose();
          router.push("/settings");
        }}
        onRecord={() => {
          onClose();
          openRecordSheet();
        }}
      />

      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  cover: {
    backgroundColor: sidebar.background,
  },
  top: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  bottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  header: {
    position: "absolute",
    left: sidebar.margin,
    right: sidebar.margin,
    height: sidebar.titleHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: sidebar.logoGap,
  },
  logo: {
    width: sidebar.logo,
    height: sidebar.logo,
    tintColor: color.label,
  },
});
