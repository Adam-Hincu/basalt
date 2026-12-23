import { cornerStyle, drawer } from "@/constants/tokens";
import { ScreenWidthContext } from "@/components/ui/screen-width";
import * as Haptics from "expo-haptics";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Pressable, StyleSheet, View } from "react-native";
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
import { useDrawerLayout } from "./use-drawer-layout";

/** Up or down travel that leaves the touch to the list under it. */
const VERTICAL_SLOP = 12;
/** Travel the other way that leaves the touch to a row's swipe actions. */
const BACKWARD_SLOP = 8;
/** How far ahead, in seconds, a flick is projected to choose where it ends. */
const FLICK_PROJECTION = 0.15;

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
 * In a wide window the panel is docked instead, always in view beside the
 * screen. The views stay the same ones, so nothing in them is lost when an
 * iPhone Duo is folded or opened.
 *
 * Both fades are covers in the background color rather than `opacity`: Liquid
 * Glass stops rendering inside a translucent parent.
 */
export function SideDrawer({ content, closeLabel, children }: SideDrawerProps) {
  const layout = useDrawerLayout();
  const {
    docked,
    panelWidth: width,
    screenLeft,
    screenWidth,
    screenFade,
  } = layout;
  const displayRadius = useDisplayCornerRadius();
  const borderRadius = docked ? 0 : displayRadius;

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

  // Docked, the screen is in its own place, and it is what is left once the
  // window is narrow again.
  useEffect(() => {
    if (!docked) return;
    setIsOpen(false);
    scheduleOnUI(() => {
      "worklet";
      cancelAnimation(progress);
      target.set(0);
      progress.set(0);
    });
  }, [docked, progress, target]);

  const open = useCallback(() => {
    dismissKeyboard();
    scheduleOnUI(settle, 1, 0);
  }, [settle]);
  const close = useCallback(() => scheduleOnUI(settle, 0, 0), [settle]);

  const drag = useMemo(() => {
    const pan = Gesture.Pan()
      .enabled(!docked)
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
  }, [docked, dragStart, isOpen, progress, settle, width]);

  const panelStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: docked
          ? 1
          : interpolate(progress.get(), [0, 1], [drawer.restScale, 1]),
      },
    ],
  }));
  const panelCoverStyle = useAnimatedStyle(() => ({
    opacity: docked
      ? 0
      : interpolate(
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
    opacity: progress.get() * screenFade,
  }));
  const edgeStyle = useAnimatedStyle(() => ({ opacity: progress.get() }));

  const context = useMemo(
    () => ({ isOpen, docked, open, close, dragRef }),
    [close, docked, isOpen, open],
  );

  return (
    <SideDrawerContext value={context}>
      <GestureHandlerRootView style={styles.root}>
        <GestureDetector gesture={drag}>
          <View collapsable={false} style={styles.root}>
            <Animated.View
              accessibilityElementsHidden={!isOpen && !docked}
              pointerEvents={isOpen || docked ? "auto" : "none"}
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
              style={[
                styles.layer,
                styles.card,
                docked ? null : styles.raised,
                { borderRadius, left: screenLeft },
                cardStyle,
              ]}
            >
              <View
                accessibilityElementsHidden={isOpen}
                collapsable={false}
                style={[styles.layer, styles.clip, { borderRadius }]}
              >
                <View collapsable={false} style={styles.layer}>
                  <ScreenWidthContext value={docked ? screenWidth : null}>
                    {children}
                  </ScreenWidthContext>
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
              {docked ? (
                <View pointerEvents="none" style={styles.divider} />
              ) : null}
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
  },
  raised: drawer.shadow,
  divider: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: StyleSheet.hairlineWidth,
    backgroundColor: drawer.edge,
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
