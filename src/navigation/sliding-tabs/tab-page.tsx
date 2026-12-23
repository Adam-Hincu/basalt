import { ProgressiveBlur } from "@/components/ui/progressive-blur";
import { useScreenWidth } from "@/components/ui/screen-width";
import { color, tabBar } from "@/constants/tokens";
import { useEffect, useState, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedReaction,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { useTabBarInset } from "./use-tab-bar-inset";
import type { TabMotion } from "./use-tab-motion";

/** How far a screen travels for one whole tab, as a fraction of its width. */
const TRAVEL = 0.3;
/** Depth of a screen that waits under the one on display. */
const UNDER = -1;
/** A new screen gets this long, in ms, to lay out before it is shown. */
const LAYOUT_MS = 50;

type TabPageProps = {
  index: number;
  count: number;
  focused: boolean;
  /** Blur the content that runs under the bar. */
  blurred: boolean;
  motion: TabMotion;
  children: ReactNode;
};

/**
 * Where a screen is, in tabs: 0 is in place, 1 is one to the right. Null when it
 * has no part in what is on screen: a glide only involves the two tabs it runs
 * between, however many lie in the middle.
 */
function offsetOf(index: number, { glide, travel, position }: TabMotion) {
  "worklet";
  const pair = glide.get();
  if (!pair) return index - position.get();
  const direction = pair.to > pair.from ? 1 : -1;
  if (index === pair.to) return direction * (1 - travel.get());
  if (index === pair.from) return -direction * travel.get();
  return null;
}

/** Moved sideways, and in front of or behind the others by its depth. */
function place(x: number, depth: number) {
  "worklet";
  const matrix = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, 0, depth, 1];
  return { transform: [{ matrix }] };
}

/**
 * One tab's screen. It slides a little with the pill and is fully faded at the
 * midpoint, where the next screen takes over and fades in. It loads the first
 * time it is about to be shown.
 *
 * The others wait in place under it. Off to the side they would miss what
 * changes at the edges of the display: folding an iPhone Duo moves its bars.
 *
 * The fade is a cover in the background color rather than `opacity` on the
 * screen: Liquid Glass in the navigation bar stops rendering inside a
 * translucent parent.
 */
export function TabPage({
  index,
  count,
  focused,
  blurred,
  motion,
  children,
}: TabPageProps) {
  const width = useScreenWidth();
  const { height: barHeight } = useTabBarInset();
  const reduceMotion = useReducedMotion();
  const distance = reduceMotion ? 0 : width * TRAVEL;

  const [loaded, setLoaded] = useState(focused);
  if (focused && !loaded) setLoaded(true);
  const ready = useSharedValue(focused);

  useAnimatedReaction(
    () => {
      const offset = offsetOf(index, motion);
      return offset !== null && Math.abs(offset) < 1;
    },
    (near, before) => {
      if (near && !before) scheduleOnRN(setLoaded, true);
    },
  );

  useEffect(() => {
    if (!loaded) return;
    const timeout = setTimeout(() => ready.set(true), LAYOUT_MS);
    return () => clearTimeout(timeout);
  }, [loaded, ready]);

  const pageStyle = useAnimatedStyle(() => {
    // In place, under its cover, until it is laid out: a navigation bar first
    // laid out off to the side loses its title margin and never gets it back.
    if (!ready.get()) return place(0, 0);

    // Only one screen shows at a time.
    const offset = offsetOf(index, motion);
    const shown = offset !== null && Math.abs(offset) < 0.5;
    return shown ? place(offset * distance, 0) : place(0, UNDER);
  });

  const coverStyle = useAnimatedStyle(() => {
    if (!ready.get()) return { opacity: 1 };
    if (motion.glide.get()) {
      const offset = offsetOf(index, motion) ?? 1;
      return { opacity: Math.min(1, Math.abs(offset) * 2) };
    }
    // Pulling past the ends moves the screen without fading it.
    const inside = Math.min(count - 1, Math.max(0, motion.position.get()));
    return { opacity: Math.min(1, Math.abs(index - inside) * 2) };
  });

  return (
    <Animated.View
      accessibilityElementsHidden={!focused}
      pointerEvents={focused ? "auto" : "none"}
      style={[StyleSheet.absoluteFill, { zIndex: count - index }, pageStyle]}
    >
      <View collapsable={false} style={styles.content}>
        {loaded ? children : null}
      </View>
      {blurred ? (
        <ProgressiveBlur
          edge="bottom"
          height={barHeight + tabBar.blurRise}
          ramp={tabBar.blurRamp}
          color={color.groupedBackground}
        />
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
  cover: {
    backgroundColor: color.groupedBackground,
  },
});
