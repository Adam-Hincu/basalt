import { HostScrollView } from "@/components/ui/host-scroll-view";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { DEVELOPMENT_MODE } from "@/constants/development";
import { color, fg, flexLeading, fontStyle, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  openItem,
  useActiveId,
  useLibraryItems,
  type LibraryItem,
} from "@/library";
import { Button, Host, Image as Icon, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useSideDrawer } from "../side-drawer";
import { SidebarBar } from "./sidebar-bar";
import { SidebarSection } from "./sidebar-section";

const logo = require("@/assets/splash-screen/basalt-dark.png");

/** Everything outside the trash, each item in one section. */
function sectionsOf(items: readonly LibraryItem[]) {
  const pinned: LibraryItem[] = [];
  const notes: LibraryItem[] = [];
  const recordings: LibraryItem[] = [];
  for (const item of items) {
    if (item.trashed) continue;
    if (item.pinned) pinned.push(item);
    else if (item.kind === "note") notes.push(item);
    else recordings.push(item);
  }
  return { pinned, notes, recordings };
}

/**
 * Sidebar content: Basalt at the top, the whole library in one scrolling list,
 * and settings, trash, and record floating at the bottom.
 *
 * Everything ignores the safe area, and the insets are applied here instead: the
 * drawer scales this, which changes the safe area on every frame.
 */
export function Sidebar() {
  const { t } = useTranslation();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { close, docked } = useSideDrawer();
  const items = useLibraryItems();
  const activeId = useActiveId();
  const { pinned, notes, recordings } = useMemo(
    () => sectionsOf(items),
    [items],
  );

  // Docked, the status bar is over the screen beside it.
  const headerTop = docked
    ? sidebar.minPaddingTop
    : Math.max(sidebar.minPaddingTop, insets.top);
  const headerHeight = headerTop + sidebar.headerHeight;
  const barBottom = Math.max(
    sidebar.minPaddingBottom,
    insets.bottom - sidebar.bottomOverlap,
  );
  const barHeight = barBottom + sidebar.control;

  const open = useCallback(
    (id: string) => {
      openItem(id);
      close();
    },
    [close],
  );

  return (
    <View style={styles.root}>
      <HostScrollView
        seedColor={color.label}
        contentStyle={{
          paddingTop: headerHeight,
          paddingBottom: barHeight + sidebar.sectionGap,
          paddingLeft: insets.left + sidebar.margin - sidebar.rowInset,
          paddingRight: sidebar.margin - sidebar.rowInset,
        }}
      >
        <VStack
          alignment="leading"
          spacing={sidebar.sectionGap}
          modifiers={[flexLeading]}
        >
          {pinned.length > 0 ? (
            <SidebarSection
              title={t("sidebar.pinned")}
              systemImage="pin"
              items={pinned}
              initialCount={sidebar.initialPinned}
              activeId={activeId}
              onOpen={open}
            />
          ) : null}
          <SidebarSection
            title={t("sidebar.notes")}
            systemImage="note.text"
            items={notes}
            empty={t("sidebar.noNotes")}
            initialCount={sidebar.initialNotes}
            activeId={activeId}
            onOpen={open}
          />
          <SidebarSection
            title={t("sidebar.recordings")}
            systemImage="waveform"
            items={recordings}
            empty={t("sidebar.noRecordings")}
            initialCount={sidebar.initialRecordings}
            activeId={activeId}
            onOpen={open}
          />
        </VStack>
      </HostScrollView>

      <ProgressiveBlur
        edge="top"
        height={headerHeight + sidebar.blurReach}
        ramp={sidebar.headerRamp}
        color={sidebar.background}
      />
      <ProgressiveBlur
        edge="bottom"
        height={barHeight + sidebar.blurRise}
        ramp={sidebar.blurRamp}
        color={sidebar.background}
      />

      <View
        pointerEvents="box-none"
        style={[
          styles.header,
          { top: headerTop, left: insets.left + sidebar.margin },
        ]}
      >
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
        {DEVELOPMENT_MODE ? (
          <Host matchContents ignoreSafeArea="all" style={styles.devTools}>
            <Button
              onPress={() => router.push("/dev-tools")}
              modifiers={[
                buttonStyle("plain"),
                accessibilityLabel(t("devTools.title")),
              ]}
            >
              <Icon
                systemName="hammer"
                size={sidebar.icon}
                color={color.secondaryLabel}
                modifiers={[
                  frame({
                    width: sidebar.titleHeight,
                    height: sidebar.titleHeight,
                    alignment: "trailing",
                  }),
                  contentShape(shapes.rectangle()),
                ]}
              />
            </Button>
          </Host>
        ) : null}
      </View>

      <SidebarBar
        bottom={barBottom}
        left={insets.left + sidebar.margin}
        onSettings={() => router.push("/settings")}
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
    right: sidebar.margin,
    height: sidebar.titleHeight,
    flexDirection: "row",
    alignItems: "center",
    gap: sidebar.logoGap,
  },
  devTools: {
    marginLeft: "auto",
  },
  logo: {
    width: sidebar.logo,
    height: sidebar.logo,
    tintColor: color.label,
  },
});
