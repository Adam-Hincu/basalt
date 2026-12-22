import type { Href } from "expo-router";
import { TabSlot, useTabsWithTriggers } from "expo-router/ui";
import { StyleSheet, View } from "react-native";

type StackedTabsProps = {
  /** Routes of the layout, by name inside its folder. */
  tabs: readonly { name: string; href: Href }[];
};

/**
 * Tabs without a bar or a transition: the sidebar's selection switches them.
 *
 * All of them are laid out up front, on top of each other. The sidebar opens
 * one while the current one is still slid aside, and a navigation bar first
 * laid out off screen loses its title margin for good.
 */
export function StackedTabs({ tabs }: StackedTabsProps) {
  // Expo Router hands the focused tab down as `NavigationContent` renders, which
  // React Compiler would skip: its props never change.
  "use no memo";

  const { NavigationContent } = useTabsWithTriggers({
    triggers: tabs.map(({ name, href }) => ({ type: "internal", name, href })),
  });

  return (
    <NavigationContent>
      <TabSlot
        detachInactiveScreens={false}
        style={styles.slot}
        renderFn={(descriptor, { isFocused }) => (
          <View
            key={descriptor.route.key}
            accessibilityElementsHidden={!isFocused}
            collapsable={false}
            pointerEvents={isFocused ? "auto" : "none"}
            style={[StyleSheet.absoluteFill, { zIndex: isFocused ? 1 : 0 }]}
          >
            {descriptor.render()}
          </View>
        )}
      />
    </NavigationContent>
  );
}

const styles = StyleSheet.create({
  slot: {
    flexBasis: 0,
    flexShrink: 1,
  },
});
