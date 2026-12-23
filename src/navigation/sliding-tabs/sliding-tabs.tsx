import { color } from "@/constants/tokens";
import type { Href } from "expo-router";
import { useVerticalBarEdgeIOS } from "expo-status-bar";
import { TabSlot, useTabsWithTriggers } from "expo-router/ui";
import { use, useCallback, useMemo } from "react";
import { StyleSheet, View } from "react-native";

import { SideDrawerContext } from "../side-drawer";
import { TabBar, type TabBarItem } from "./tab-bar";
import { TabPage } from "./tab-page";
import { TabsContext } from "./tabs-context";
import { useTabMotion } from "./use-tab-motion";

export type SlidingTab = TabBarItem & {
  /** Route name inside the layout's folder. */
  name: string;
  href: Href;
  /** The screen blurs its own bottom, for something that floats above the bar. */
  ownBlur?: boolean;
};

type SlidingTabsProps = {
  tabs: readonly SlidingTab[];
  /** Only the first tab shows, without the bar. */
  barHidden?: boolean;
};

/**
 * Tab navigator with a finger-driven bar. A tab loads when it is first about to
 * show, and stays mounted from then on.
 */
export function SlidingTabs({ tabs, barHidden = false }: SlidingTabsProps) {
  // Expo Router hands the focused tab down as `NavigationContent` renders, which
  // React Compiler would skip: its props never change.
  "use no memo";

  const { state, navigation, NavigationContent } = useTabsWithTriggers({
    triggers: tabs.map(({ name, href }) => ({ type: "internal", name, href })),
  });
  const focusedName = state.routes[state.index]?.name;
  const index = Math.max(
    0,
    tabs.findIndex((tab) => tab.name === focusedName),
  );

  const select = useCallback(
    (next: number) => {
      navigation.dispatch({
        type: "JUMP_TO",
        payload: { name: tabs[next].name },
      });
    },
    [navigation, tabs],
  );

  /** Same as a system tab bar: the tab's own stack goes back to its list. */
  const reselect = useCallback(
    (next: number) => {
      const route = state.routes.find((item) => item.name === tabs[next].name);
      if (!route) return;
      navigation.emit({
        type: "tabPress",
        target: route.key,
        canPreventDefault: true,
      });
    },
    [navigation, state.routes, tabs],
  );

  const { motion, gesture, activate } = useTabMotion({
    count: tabs.length,
    index,
    onSelect: select,
    onReselect: reselect,
    // A slide along the bar does not open the drawer around it, if there is one.
    blocks: use(SideDrawerContext)?.dragRef,
  });

  const vertical = useVerticalBarEdgeIOS() !== null;
  const surrounding = useMemo(
    () => (barHidden ? null : { items: tabs, index, activate }),
    [activate, barHidden, index, tabs],
  );

  return (
    <View style={styles.root}>
      <NavigationContent>
        {/* Its own layer: the pages order themselves with `zIndex`, which
            would otherwise put the first one over the bar's tooltip. */}
        <View collapsable={false} style={styles.pages}>
          <TabSlot
            detachInactiveScreens={false}
            style={styles.slot}
            renderFn={(descriptor, { isFocused }) => {
              const page = tabs.findIndex(
                (tab) => tab.name === descriptor.route.name,
              );
              return (
                <TabPage
                  key={descriptor.route.key}
                  index={page}
                  count={tabs.length}
                  blurred={!tabs[page]?.ownBlur}
                  focused={isFocused}
                  motion={motion}
                >
                  <TabsContext value={surrounding}>
                    {descriptor.render()}
                  </TabsContext>
                </TabPage>
              );
            }}
          />
        </View>
        {barHidden || vertical ? null : (
          <TabBar
            items={tabs}
            index={index}
            motion={motion}
            gesture={gesture}
            onActivate={activate}
          />
        )}
      </NavigationContent>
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
  slot: {
    flexBasis: 0,
    flexShrink: 1,
  },
});
