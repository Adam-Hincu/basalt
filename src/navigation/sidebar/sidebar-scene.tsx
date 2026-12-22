import {
  color,
  cornerStyle,
  sidebar,
  supportsLiquidGlass,
} from "@/constants/tokens";
import { useDrawerProgress } from "expo-router/drawer";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

import { DisplayCorners, DisplayEdge } from "./display-corners";

/** `ConcentricRectangle` arrived with Liquid Glass, in iOS 26. */
const concentric = supportsLiquidGlass;

/**
 * The screen beside the sidebar. While the sidebar is open it keeps the
 * physical display's round corners, gets a hairline edge, and fades into the
 * background.
 *
 * The fade is a cover rather than `opacity` on the screen: Liquid Glass in the
 * navigation bar stops rendering inside a translucent parent.
 */
export function SidebarScene({ children }: { children: ReactNode }) {
  const progress = useDrawerProgress();

  // Before iOS 26: a fixed radius, and square at rest for displays without
  // round corners.
  const fallbackCorners = useAnimatedStyle(() => ({
    borderRadius:
      !concentric && progress.get() > 0 ? sidebar.fallbackRadius : 0,
  }));
  const coverStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * sidebar.sceneFade,
  }));
  const cornersStyle = useAnimatedStyle(() => ({
    opacity: progress.get() > 0 ? 1 : 0,
  }));
  const edgeStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <Animated.View style={[styles.scene, fallbackCorners]}>
      <View style={styles.content}>{children}</View>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      />
      {concentric ? (
        <Animated.View
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, cornersStyle]}
        >
          <DisplayCorners />
        </Animated.View>
      ) : null}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          concentric ? null : styles.fallbackEdge,
          edgeStyle,
        ]}
      >
        {concentric ? <DisplayEdge /> : null}
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scene: {
    flex: 1,
    overflow: "hidden",
    borderCurve: cornerStyle,
  },
  content: {
    flex: 1,
  },
  cover: {
    backgroundColor: sidebar.background,
  },
  fallbackEdge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: color.separator,
    borderRadius: sidebar.fallbackRadius,
    borderCurve: cornerStyle,
  },
});
