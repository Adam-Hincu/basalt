import { useOpenRecordSheet } from "@/components/record-sheet/record-sheet";
import { HostScrollView } from "@/components/ui/host-scroll-view";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { color, fg, flexLeading, fontStyle, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import { Host, Text, VStack } from "@expo/ui/swift-ui";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSideDrawer } from "../side-drawer";
import { SidebarBar } from "./sidebar-bar";
import { SidebarSection } from "./sidebar-section";

const logo = require("@/assets/splash-screen/basalt-dark.png");

export type SidebarList = "notes" | "drafts";

type SidebarProps = {
  /** A section title was tapped. The sidebar closes by itself. */
  onOpenList: (list: SidebarList) => void;
};

/**
 * Sidebar content: Basalt at the top, notes and recordings in one scrolling
 * list, and settings, search, and record floating at the bottom.
 *
 * Everything ignores the safe area, and the insets are applied here instead: the
 * drawer scales this, which changes the safe area on every frame.
 */
export function Sidebar({ onOpenList }: SidebarProps) {
  const { t } = useTranslation();
  const router = useRouter();
  const openRecordSheet = useOpenRecordSheet();
  const insets = useSafeAreaInsets();
  const { close } = useSideDrawer();

  const headerHeight = insets.top + sidebar.headerHeight;
  const barBottom = Math.max(
    sidebar.minPaddingBottom,
    insets.bottom - sidebar.bottomOverlap,
  );
  const barHeight = barBottom + sidebar.control;

  // The sidebar stays open under a pushed screen, and is there again on the way
  // back. Closing it during the push would show the background in between.
  const openNote = (id: string) => {
    router.push({ pathname: "/note/[id]", params: { id } });
  };

  return (
    <View style={styles.root}>
      <HostScrollView
        insets="none"
        showsIndicator={false}
        contentStyle={{
          paddingTop: headerHeight,
          paddingBottom: barHeight + sidebar.sectionGap,
          paddingHorizontal: sidebar.margin,
        }}
      >
        <VStack
          alignment="leading"
          spacing={sidebar.sectionGap}
          modifiers={[flexLeading]}
        >
          <SidebarSection
            title={t("sidebar.notes")}
            empty={t("notes.empty.title")}
            items={notes}
            initialCount={sidebar.initialNotes}
            onPressTitle={() => {
              onOpenList("notes");
              close();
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
              close();
            }}
            onPressItem={openNote}
          />
        </VStack>
      </HostScrollView>

      <ProgressiveBlur
        edge="top"
        height={headerHeight + sidebar.blurReach}
        color={sidebar.background}
      />
      <ProgressiveBlur
        edge="bottom"
        height={barHeight + sidebar.blurRise}
        color={sidebar.background}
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
        onSettings={() => router.push("/settings")}
        onRecord={openRecordSheet}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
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
