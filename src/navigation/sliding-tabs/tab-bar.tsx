import { color, tabBar } from "@/constants/tokens";
import { SymbolView, type SymbolViewProps } from "expo-symbols";
import type { ComponentProps } from "react";
import { StyleSheet, Text, View } from "react-native";
import {
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";

import { ProgressiveBlur } from "../../../modules/progressive-blur";
import { useTabBarInset } from "./use-tab-bar-inset";
import { FOLLOW_SPRING, type TabMotion } from "./use-tab-motion";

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
  const { position, press } = motion;

  const iconStyle = useAnimatedStyle(() => {
    const near = Math.max(0, 1 - Math.abs(position.get() - index));
    const held = 1 + (tabBar.iconPressScale - 1) * press.get();
    return {
      transform: [{ scale: 1 + (tabBar.iconScale * held - 1) * near }],
    };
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

/**
 * Name of the tab under the finger, in one capsule above the bar. It leans
 * toward the pill rather than sitting on top of it, and arrives a little late;
 * on a new tab the name changes at once while the capsule is still on its way.
 */
function TabTooltip({
  items,
  motion,
}: {
  items: readonly TabBarItem[];
  motion: TabMotion;
}) {
  const { active, tooltip, tooltipPosition } = motion;
  const widths = useSharedValue<number[]>(items.map(() => 0));
  const width = useSharedValue(0);

  useAnimatedReaction(
    () => widths.get()[active.get()] ?? 0,
    (next, previous) => {
      // Nothing to animate from while hidden or on the first measurement.
      const still = !previous || tooltip.get() === 0;
      width.set(still ? next : withSpring(next, FOLLOW_SPRING));
    },
  );

  const slotStyle = useAnimatedStyle(() => {
    const shown = tooltip.get();
    return {
      opacity: shown,
      transform: [
        { translateX: tooltipPosition.get() * tabBar.slot },
        { translateY: (1 - shown) * tabBar.tooltipRise },
        {
          scale: tabBar.tooltipMinScale + (1 - tabBar.tooltipMinScale) * shown,
        },
      ],
    };
  });
  const capsuleStyle = useAnimatedStyle(() => ({ width: width.get() }));

  return (
    <Animated.View
      accessibilityElementsHidden
      pointerEvents="none"
      style={[styles.tooltipSlot, slotStyle]}
    >
      <Animated.View style={[styles.tooltip, capsuleStyle]}>
        {items.map((item, index) => (
          <TooltipLabel
            key={item.name}
            label={item.label}
            index={index}
            active={active}
            onWidth={(next) => {
              // On the UI thread: all names are measured in the same pass, and
              // reading here would lose every width but the last.
              widths.modify((all) => {
                "worklet";
                return all.map((value, at) => (at === index ? next : value));
              });
            }}
          />
        ))}
      </Animated.View>
    </Animated.View>
  );
}

function TooltipLabel({
  label,
  index,
  active,
  onWidth,
}: {
  label: string;
  index: number;
  active: TabMotion["active"];
  onWidth: (width: number) => void;
}) {
  const style = useAnimatedStyle(() => ({
    opacity: active.get() === index ? 1 : 0,
  }));

  return (
    // Wider than the capsule, so a name is never cut while it is measured.
    <Animated.View style={[styles.tooltipLabelSlot, style]}>
      <Text
        dynamicTypeRamp="subheadline"
        maxFontSizeMultiplier={1.5}
        numberOfLines={1}
        onLayout={(event) => onWidth(event.nativeEvent.layout.width)}
        style={styles.tooltipLabel}
      >
        {label}
      </Text>
    </Animated.View>
  );
}

/**
 * Flat, icon-only tab bar. Tap a tab, or put a finger on the bar and slide:
 * the pill, the icons and the screens follow it. It floats: the screens run to
 * the bottom edge and blur away behind it.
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
  const { height, paddingBottom } = useTabBarInset();
  const { position, trail, press, dip } = motion;

  const pillStyle = useAnimatedStyle(() => {
    const size =
      (1 + (tabBar.pressScale - 1) * press.get()) *
      (1 - (1 - tabBar.dipScale) * dip.get() * (1 - press.get()));
    // Longer and flatter the faster it moves.
    const stretch = Math.min(
      tabBar.maxStretch,
      Math.abs(position.get() - trail.get()) * tabBar.stretch,
    );
    return {
      transform: [
        { translateX: position.get() * tabBar.slot },
        { scaleX: size * (1 + stretch) },
        { scaleY: size * (1 - stretch * tabBar.flatten) },
      ],
    };
  });

  return (
    <GestureHandlerRootView style={[styles.bar, { paddingBottom }]}>
      <ProgressiveBlur
        tint={color.groupedBackground}
        style={[styles.blur, { height: height + tabBar.blurRise }]}
      />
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
          <TabTooltip items={items} motion={motion} />
        </View>
      </GestureDetector>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingTop: tabBar.paddingTop,
    overflow: "visible",
    zIndex: 1,
  },
  blur: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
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
  tooltipSlot: {
    position: "absolute",
    left: 0,
    bottom: tabBar.pillHeight + tabBar.tooltipGap,
    width: tabBar.slot,
    alignItems: "center",
  },
  tooltip: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: tabBar.tooltipHeight,
    borderRadius: tabBar.tooltipHeight / 2,
    borderCurve: "continuous",
    backgroundColor: tabBar.tooltip,
  },
  tooltipLabelSlot: {
    position: "absolute",
    width: tabBar.slot * 2,
    alignItems: "center",
  },
  tooltipLabel: {
    paddingHorizontal: tabBar.tooltipPadding,
    color: tabBar.tooltipLabel,
    fontSize: tabBar.tooltipFontSize,
    fontWeight: "600",
  },
});
