import { color, sidebar } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  TabBar,
  TabPage,
  useTabMotion,
  type TabBarItem,
} from "@/navigation/sliding-tabs";
import { NotesList } from "@/pages/shared/notes-list";
import drafts from "@/pages/shared/placeholder-data/drafts/index.json";
import notes from "@/pages/shared/placeholder-data/notes/index.json";
import { useNavigation, useRouter } from "expo-router";
import { DrawerActions } from "expo-router/react-navigation";
import { useCallback, useMemo, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AskTab } from "./ask-tab";
import { PlaygroundHeader } from "./playground-header";
import { PLAYGROUND_TABS, usePlaygroundTab, type PlaygroundTab } from "./tabs";

function noop() {}

/**
 * Trial screen for parts that are not in the app yet, together with the
 * sidebar: the prompt input and the sliding tab bar.
 */
export function PlaygroundPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const navigation = useNavigation();
  const { top } = useSafeAreaInsets();
  const { tab, setTab } = usePlaygroundTab();
  const index = PLAYGROUND_TABS.indexOf(tab);

  const { motion, gesture, activate } = useTabMotion({
    count: PLAYGROUND_TABS.length,
    index,
    onSelect: useCallback(
      (next: number) => setTab(PLAYGROUND_TABS[next]),
      [setTab],
    ),
    onReselect: noop,
  });

  const items = useMemo<(TabBarItem & { name: PlaygroundTab })[]>(
    () => [
      {
        name: "ask",
        label: t("devTools.playground.ask"),
        icon: "bubble.left",
        selectedIcon: "bubble.left.fill",
      },
      {
        name: "notes",
        label: t("notes.title"),
        icon: "doc.text",
        selectedIcon: "doc.text.fill",
      },
      {
        name: "drafts",
        label: t("drafts.title"),
        icon: "square.dashed",
        selectedIcon: "square.dashed.inset.filled",
      },
    ],
    [t],
  );

  const belowHeader = { paddingTop: top + sidebar.headerHeight };
  const pages: Record<PlaygroundTab, ReactNode> = {
    ask: <AskTab />,
    notes: (
      <View style={[styles.list, belowHeader]}>
        <NotesList
          items={notes}
          empty={{ title: t("notes.empty.title"), systemImage: "note.text" }}
        />
      </View>
    ),
    drafts: (
      <View style={[styles.list, belowHeader]}>
        <NotesList
          items={drafts}
          showDescription={false}
          empty={{
            title: t("drafts.empty.title"),
            systemImage: "square.dashed",
          }}
        />
      </View>
    ),
  };

  return (
    <View style={styles.root}>
      {/* Its own layer, so the pages' `zIndex` stays below the bar's. */}
      <View collapsable={false} style={styles.pages}>
        {PLAYGROUND_TABS.map((name, at) => (
          <TabPage
            key={name}
            index={at}
            count={PLAYGROUND_TABS.length}
            focused={at === index}
            motion={motion}
          >
            {pages[name]}
          </TabPage>
        ))}
      </View>
      <PlaygroundHeader
        top={top}
        onMenu={() => navigation.dispatch(DrawerActions.openDrawer())}
        onClose={() => router.back()}
      />
      <TabBar
        items={items}
        index={index}
        motion={motion}
        gesture={gesture}
        onActivate={activate}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: color.groupedBackground,
  },
  pages: {
    ...StyleSheet.absoluteFill,
    zIndex: 0,
  },
  list: {
    flex: 1,
    backgroundColor: color.groupedBackground,
  },
});
