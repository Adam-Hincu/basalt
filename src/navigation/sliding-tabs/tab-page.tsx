import { color } from "@/constants/tokens";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
} from "react-native-reanimated";

import type { TabMotion } from "./use-tab-motion";

/** How far a screen travels for one whole tab, as a fraction of its width. */
const TRAVEL = 0.3;

type TabPageProps = {
  index: number;
  count: number;
  focused: boolean;
  motion: TabMotion;
  children: ReactNode;
};

/**
 * One tab's screen. It slides a little with the pill and is fully faded at the
 * midpoint, where the next screen takes over and fades in.
 *
 * The fade is a cover in the background color rather than `opacity` on the
 * screen: Liquid Glass in the navigation bar stops rendering inside a
 * translucent parent.
 */
export function TabPage({
  index,
  count,
  focused,
  motion,
  children,
}: TabPageProps) {
  const { width } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const travel = reduceMotion ? 0 : width * TRAVEL;
  const { position } = motion;

  const pageStyle = useAnimatedStyle(() => {
    const offset = index - position.get();
    if (Math.abs(offset) < 0.5) {
      return { transform: [{ translateX: offset * travel }] };
    }
    // Earlier tabs are stacked on top, so they step aside. Later ones wait in
    // place underneath: a navigation bar first laid out off screen loses its
    // title margin and never gets it back.
    return { transform: [{ translateX: offset < 0 ? -width * 2 : 0 }] };
  });

  const coverStyle = useAnimatedStyle(() => {
    // Pulling past the ends moves the screen without fading it.
    const inside = Math.min(count - 1, Math.max(0, position.get()));
    return { opacity: Math.min(1, Math.abs(index - inside) * 2) };
  });

  return (
    <Animated.View
      accessibilityElementsHidden={!focused}
      pointerEvents={focused ? "auto" : "none"}
      style={[StyleSheet.absoluteFill, { zIndex: count - index }, pageStyle]}
    >
      <View style={styles.content}>{children}</View>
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
