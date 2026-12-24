import { ContentUnavailable } from "@/components/ui/empty-state";
import { HostScrollView } from "@/components/ui/host-scroll-view";
import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { DEVELOPMENT_MODE } from "@/constants/development";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  placeholderBar,
  sidebar,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  loadLibrary,
  openItem,
  useActiveId,
  useLibraryItems,
  useLibraryStatus,
  type LibraryItem,
} from "@/library";
import { Button, Host, HStack, Image as Icon, Text, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityElement,
  accessibilityLabel,
  buttonStyle,
  contentShape,
  frame,
  padding,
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
  const status = useLibraryStatus();
  const loading = status === "loading";
  const { pinned, notes, recordings } = useMemo(
    () => sectionsOf(items),
    [items],
  );

  const isEmpty = pinned.length + notes.length + recordings.length === 0;
  const message =
    status === "failed" ? (
      <ContentUnavailable
        title={t("library.failed.title")}
        description={t("library.failed.description")}
        systemImage="exclamationmark.triangle"
        action={{
          label: t("actions.tryAgain"),
          onPress: () => void loadLibrary(),
        }}
      />
    ) : isEmpty && !loading ? (
      <ContentUnavailable
        title={t("sidebar.noNotes")}
        description={t("sidebar.emptyDescription")}
        systemImage="note.text"
      />
    ) : null;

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
        {message ? (
          <VStack modifiers={[frame({ height: sidebar.messageHeight })]}>
            {message}
          </VStack>
        ) : (
          <VStack
            alignment="leading"
            spacing={sidebar.sectionGap}
            modifiers={[flexLeading]}
          >
            {status === "offline" ? (
              <HStack
                spacing={sidebar.sectionIconGap}
                modifiers={[
                  padding({ horizontal: sidebar.rowInset }),
                  accessibilityElement("combine"),
                ]}
              >
                <Icon
                  systemName="wifi.slash"
                  color={color.secondaryLabel}
                  modifiers={[fontStyle("footnote")]}
                />
                <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                  {t("sidebar.offline")}
                </Text>
              </HStack>
            ) : null}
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
              loading={loading ? placeholderBar.notes : undefined}
              initialCount={sidebar.initialNotes}
              activeId={activeId}
              onOpen={open}
            />
            <SidebarSection
              title={t("sidebar.recordings")}
              systemImage="waveform"
              items={recordings}
              empty={t("sidebar.noRecordings")}
              loading={loading ? placeholderBar.recordings : undefined}
              initialCount={sidebar.initialRecordings}
              activeId={activeId}
              onOpen={open}
            />
          </VStack>
        )}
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
