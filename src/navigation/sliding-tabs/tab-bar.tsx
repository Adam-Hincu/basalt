import { color, space, tabBar } from "@/constants/tokens";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import type { TabMotion } from "./use-tab-motion";

type SymbolName = Extract<SymbolViewProps["name"], string>;

export type TabBarItem = {
  name: string;
  label: string;
  icon: SymbolName;
  /** Filled counterpart, faded in as the pill arrives. */
  selectedIcon: SymbolName;
};

type TabBarProps = {
  items: readonly TabBarItem[];
  index: number;
  motion: TabMotion;
  gesture: ComponentProps<typeof GestureDetector>["gesture"];
  onActivate: (index: number) => void;
};

function TabIcon({
  item,
  index,
  motion,
}: {
  item: TabBarItem;
  index: number;
  motion: TabMotion;
}) {
  const { position } = motion;

  const iconStyle = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(position.get() - index));
    return { transform: [{ scale: 1 + (tabBar.iconScale - 1) * near }] };
  });
  const restStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, Math.abs(position.get() - index)),
  }));
  const selectedStyle = useAnimatedStyle(() => ({
    opacity: Math.max(0, 1 - Math.abs(position.get() - index)),
  }));

  return (
    <Animated.View style={[styles.icon, iconStyle]}>
      <Animated.View style={[StyleSheet.absoluteFill, restStyle]}>
        <SymbolView
          name={item.icon}
          size={tabBar.icon}
          tintColor={tabBar.inactive}
        />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, selectedStyle]}>
        <SymbolView
          name={item.selectedIcon}
          size={tabBar.icon}
          tintColor={tabBar.active}
        />
      </Animated.View>
    </Animated.View>
  );
}

/** Tab name above the pill. Only the one under the finger is shown. */
function TabTooltip({
  label,
  index,
  motion,
}: {
  label: string;
  index: number;
  motion: TabMotion;
}) {
  const { active, position, press } = motion;

  const style = useAnimatedStyle(() => {
    const shown = active.get() === index ? press.get() : 0;
    return {
      opacity: Math.min(1, Math.max(0, shown)),
      transform: [
        { translateX: position.get() * tabBar.slot },
        { translateY: (1 - press.get()) * space.sm },
        { scale: 0.85 + 0.15 * press.get() },
      ],
    };
  });

  return (
    <Animated.View style={[styles.tooltipSlot, style]}>
      <View style={styles.tooltip}>
        <Text
          dynamicTypeRamp="headline"
          maxFontSizeMultiplier={1.5}
          numberOfLines={1}
          style={styles.tooltipLabel}
        >
          {label}
        </Text>
      </View>
    </Animated.View>
  );
}

/**
 * Flat, icon-only tab bar. Tap a tab, or put a finger on the bar and slide:
 * the pill, the icons and the screens follow it.
 *
 * Custom on purpose: the system tab bar has no finger-driven screen
 * transition. Do not replace it with `NativeTabs`.
 */
export function TabBar({
  items,
  index,
  motion,
  gesture,
  onActivate,
}: TabBarProps) {
  const insets = useSafeAreaInsets();
  const { position, press } = motion;

  const pillStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: position.get() * tabBar.slot },
      { scale: 1 + (tabBar.pressScale - 1) * press.get() },
    ],
  }));

  return (
    <GestureHandlerRootView
      style={[
        styles.bar,
        {
          paddingBottom: Math.max(
            tabBar.minPaddingBottom,
            insets.bottom - tabBar.bottomOverlap,
          ),
        },
      ]}
    >
      <GestureDetector gesture={gesture}>
        <View
          accessibilityRole="tablist"
          collapsable={false}
          style={[styles.track, { width: tabBar.slot * items.length }]}
        >
          <Animated.View
            pointerEvents="none"
            style={[styles.pillSlot, pillStyle]}
          >
            <View style={styles.pill} />
          </Animated.View>
          {items.map((item, itemIndex) => (
            <View
              key={item.name}
              accessible
              accessibilityActions={[{ name: "activate" }]}
              accessibilityLabel={item.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: index === itemIndex }}
              onAccessibilityAction={() => onActivate(itemIndex)}
              style={styles.slot}
              testID={`tab-${item.name}`}
            >
              <TabIcon item={item} index={itemIndex} motion={motion} />
            </View>
          ))}
          <View
            accessibilityElementsHidden
            pointerEvents="none"
            style={styles.tooltips}
          >
            {items.map((item, itemIndex) => (
              <TabTooltip
                key={item.name}
                label={item.label}
                index={itemIndex}
                motion={motion}
              />
            ))}
          </View>
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  bar: {
    alignItems: "center",
    paddingTop: tabBar.paddingTop,
    backgroundColor: color.groupedBackground,
    overflow: "visible",
    zIndex: 1,
  },
  track: {
    flexDirection: "row",
    height: tabBar.pillHeight,
  },
  slot: {
    width: tabBar.slot,
    height: tabBar.pillHeight,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: tabBar.icon,
    height: tabBar.icon,
  },
  pillSlot: {
    position: "absolute",
    left: 0,
    width: tabBar.slot,
    height: tabBar.pillHeight,
    alignItems: "center",
  },
  pill: {
    width: tabBar.pillWidth,
    height: tabBar.pillHeight,
    borderRadius: tabBar.pillHeight / 2,
    borderCurve: "continuous",
    backgroundColor: tabBar.pill,
  },
  tooltips: {
    position: "absolute",
    left: 0,
    bottom: tabBar.pillHeight + tabBar.tooltipGap,
  },
  tooltipSlot: {
    position: "absolute",
    bottom: 0,
    width: tabBar.slot,
    alignItems: "center",
  },
  tooltip: {
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: space.xxxl,
    borderCurve: "continuous",
    backgroundColor: tabBar.tooltip,
  },
  tooltipLabel: {
    color: tabBar.tooltipLabel,
    fontSize: tabBar.tooltipFontSize,
    fontWeight: "600",
  },
});
