import { cornerStyle, drawer } from "@/constants/tokens";
import * as Haptics from "expo-haptics";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
  type GestureType,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { scheduleOnRN, scheduleOnUI } from "react-native-worklets";

import { dismissKeyboard } from "../../../modules/native-window";
import { SideDrawerContext } from "./context";
import { useDisplayCornerRadius } from "./use-display-corner-radius";

/** Up or down travel that leaves the touch to the list under it. */
const VERTICAL_SLOP = 12;
/** Travel the other way that leaves the touch to a row's swipe actions. */
const BACKWARD_SLOP = 8;
/** How far ahead, in seconds, a flick is projected to choose where it ends. */
const FLICK_PROJECTION = 0.15;
/** Progress at which the edge line is fully drawn, so none shows at rest. */
const EDGE_IN = 0.04;

export type SideDrawerProps = {
  /** What waits behind the screen. */
  content: ReactNode;
  /** For VoiceOver, on the strip of screen that closes the drawer. */
  closeLabel: string;
  /** The screen. */
  children: ReactNode;
};

/**
 * A panel behind the screen. The screen is one card with the physical display's
 * own corners: it slides aside, fades, and clips everything inside it, bars and
 * blurs included. Drag right anywhere to open, left to close.
 *
 * Both fades are covers in the background color rather than `opacity`: Liquid
 * Glass stops rendering inside a translucent parent.
 */
export function SideDrawer({ content, closeLabel, children }: SideDrawerProps) {
  const window = useWindowDimensions();
  const width = Math.round(window.width * drawer.width);
  const borderRadius = useDisplayCornerRadius();

  const [isOpen, setIsOpen] = useState(false);
  const dragRef = useRef<GestureType | undefined>(undefined);

  /** 0 closed, 1 open. The only thing that moves. */
  const progress = useSharedValue(0);
  /** Where it is, or is heading once let go. */
  const target = useSharedValue(0);
  const dragStart = useSharedValue(0);

  const onSettle = useCallback((next: number) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setIsOpen(next === 1);
  }, []);

  const settle = useCallback(
    (next: number, velocity: number) => {
      "worklet";
      if (next !== target.get()) {
        target.set(next);
        scheduleOnRN(onSettle, next);
      }
      progress.set(
        withSpring(next, {
          ...drawer.spring,
          velocity,
          overshootClamping: true,
        }),
      );
    },
    [onSettle, progress, target],
  );

  const open = useCallback(() => {
    dismissKeyboard();
    scheduleOnUI(settle, 1, 0);
  }, [settle]);
  const close = useCallback(() => scheduleOnUI(settle, 0, 0), [settle]);

  const drag = useMemo(() => {
    const pan = Gesture.Pan()
      .withRef(dragRef)
      .failOffsetY([-VERTICAL_SLOP, VERTICAL_SLOP])
      .onStart((event) => {
        cancelAnimation(progress);
        // From here on, so the travel that started the drag does not jump.
        dragStart.set(progress.get() - event.translationX / width);
        scheduleOnRN(dismissKeyboard);
      })
      .onUpdate((event) => {
        const next = dragStart.get() + event.translationX / width;
        progress.set(Math.min(1, Math.max(0, next)));
      })
      .onEnd((event) => {
        const velocity = event.velocityX / width;
        const landing = progress.get() + velocity * FLICK_PROJECTION;
        settle(landing > 0.5 ? 1 : 0, velocity);
      });

    return isOpen
      ? pan.activeOffsetX([-drawer.dragStart, drawer.dragStart])
      : pan.activeOffsetX(drawer.dragStart).failOffsetX(-BACKWARD_SLOP);
  }, [dragStart, isOpen, progress, settle, width]);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(progress.get(), [0, 1], [drawer.restScale, 1]) },
    ],
  }));
  const panelCoverStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.get(),
      [0, drawer.visibleAt],
      [1, 0],
      Extrapolation.CLAMP,
    ),
  }));
  const cardStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.get() * width }],
  }));
  const cardCoverStyle = useAnimatedStyle(() => ({
    opacity: progress.get() * drawer.fade,
  }));
  const edgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      progress.get(),
      [0, EDGE_IN],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  }));

  const context = useMemo(
    () => ({ isOpen, open, close, dragRef }),
    [close, isOpen, open],
  );

  return (
    <SideDrawerContext value={context}>
      <GestureHandlerRootView style={styles.root}>
        <GestureDetector gesture={drag}>
          <View collapsable={false} style={styles.root}>
            <Animated.View
              accessibilityElementsHidden={!isOpen}
              pointerEvents={isOpen ? "auto" : "none"}
              style={[styles.panel, { width }, panelStyle]}
            >
              {/* Own layers, never flattened: otherwise a `zIndex` inside the
                  content or the screen would lift it above what covers it. */}
              <View collapsable={false} style={styles.layer}>
                {content}
              </View>
              <Animated.View
                pointerEvents="none"
                style={[styles.layer, styles.cover, panelCoverStyle]}
              />
            </Animated.View>

            <Animated.View
              style={[styles.layer, styles.card, { borderRadius }, cardStyle]}
            >
              <View
                accessibilityElementsHidden={isOpen}
                collapsable={false}
                style={[styles.layer, styles.clip, { borderRadius }]}
              >
                <View collapsable={false} style={styles.layer}>
                  {children}
                </View>
                <Animated.View
                  pointerEvents="none"
                  style={[styles.layer, styles.cover, cardCoverStyle]}
                />
              </View>
              <Animated.View
                pointerEvents="none"
                style={[styles.layer, styles.edge, { borderRadius }, edgeStyle]}
              />
              {isOpen ? (
                <Pressable
                  accessibilityLabel={closeLabel}
                  accessibilityRole="button"
                  onPress={close}
                  style={styles.layer}
                />
              ) : null}
            </Animated.View>
          </View>
        </GestureDetector>
      </GestureHandlerRootView>
    </SideDrawerContext>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: drawer.background,
  },
  layer: {
    ...StyleSheet.absoluteFill,
  },
  panel: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
  },
  card: {
    backgroundColor: drawer.background,
    borderCurve: cornerStyle,
    ...drawer.shadow,
  },
  clip: {
    borderCurve: cornerStyle,
    overflow: "hidden",
  },
  cover: {
    backgroundColor: drawer.background,
  },
  edge: {
    borderColor: drawer.edge,
    borderCurve: cornerStyle,
    borderWidth: StyleSheet.hairlineWidth,
    // Nothing to clip, but only then does React Native draw a continuous curve.
    // A circular one leaves the line outside the card at the corners.
    overflow: "hidden",
  },
});
