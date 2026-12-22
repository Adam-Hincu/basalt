import { cornerStyle, sidebar } from "@/constants/tokens";
import { useDrawerProgress } from "expo-router/drawer";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle } from "react-native-reanimated";

/**
 * The screen beside the sidebar. While the sidebar is open it gets the
 * display's round corners and a hairline edge, and fades into the background.
 *
 * The fade is a cover rather than `opacity` on the screen: Liquid Glass in the
 * navigation bar stops rendering inside a translucent parent.
 */
export function SidebarScene({ children }: { children: ReactNode }) {
  const progress = useDrawerProgress();

  // Square at rest, for displays without round corners.
  const cornerStyles = useAnimatedStyle(() => ({
    borderRadius: progress.get() > 0 ? sidebar.sceneRadius : 0,
  }));
  const coverStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * sidebar.sceneFade,
  }));
  const edgeStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  return (
    <Animated.View style={[styles.scene, cornerStyles]}>
      <View style={styles.content}>{children}</View>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.cover, coverStyle]}
      />
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.edge, edgeStyle]}
      />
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
  edge: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: sidebar.sceneEdge,
    borderRadius: sidebar.sceneRadius,
    borderCurve: cornerStyle,
  },
});
