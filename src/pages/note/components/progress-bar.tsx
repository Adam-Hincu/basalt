import { color, fg, flexLeading, fontStyle, space } from "@/constants/tokens";
import { SideDrawerContext } from "@/navigation/side-drawer";
import {
  Group,
  HStack,
  RNHostView,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, View, type LayoutChangeEvent } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  defineAnimation,
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type AnimationCallback,
} from "react-native-reanimated";

const TRACK_HEIGHT = space.sm;
const TRACK_HEIGHT_ACTIVE = space.md;
/** Fixed, so the touch area never decides how tall the player is. */
const HITBOX_HEIGHT = space.xxxl;

const PLAYBACK_SYNC_MS = 90;
const INTERACTION_EASE_IN_MS = 160;
const INTERACTION_EASE_OUT_MS = 420;
const MIN_FLING_VELOCITY_PX_S = 80;
const RUBBER_BAND_FACTOR = 0.38;
const MAX_STRETCH_RATIO = 0.09;
const MAX_OVERSCROLL = 0.22;
const MAX_EDGE_THINNING = 0.58;
const DEFAULT_ACCESSIBILITY_STEP = 0.05;

/** `UIScrollViewDecelerationRateFast` — velocity multiplier per millisecond. */
const DECELERATION_RATE = 0.99;
const DECELERATION_SCALE = 1000 * Math.log(DECELERATION_RATE);
/** UIKit settles when the remaining travel is about a tenth of a point. */
const REST_EPSILON_PT = 0.1;
const REST_VELOCITY = 0.1;
const REST_DISPLACEMENT = 0.002;
const MAX_FRAME_DT = 0.032;
const EDGE_STIFFNESS = 160;
const EDGE_DAMPING = 26;
const COAST_PHASE = 0;
const SPRING_PHASE = 1;

const easeOutCubic = Easing.out(Easing.cubic);

function clamp01(value: number) {
  "worklet";
  if (value !== value) return 0; // NaN-safe on both JS and UI threads.
  return Math.min(1, Math.max(0, value));
}

function constrainProgress(value: number, allowOverscroll: boolean) {
  "worklet";
  if (!allowOverscroll) return clamp01(value);
  return Math.min(1 + MAX_OVERSCROLL, Math.max(-MAX_OVERSCROLL, value));
}

/** Diminishing edge resistance: more pull => less additional visual travel. */
function rubberBand(distance: number, dimension: number) {
  "worklet";

  const magnitude = Math.abs(distance);
  if (magnitude === 0 || dimension <= 0) return 0;

  const banded =
    (dimension * RUBBER_BAND_FACTOR * magnitude) /
    (dimension + RUBBER_BAND_FACTOR * magnitude);
  const capped = Math.min(banded, dimension * MAX_STRETCH_RATIO);
  return distance < 0 ? -capped : capped;
}

function appleCoast(startProgress: number, startVelocity: number, elapsed: number) {
  "worklet";
  const decay = Math.pow(DECELERATION_RATE, elapsed * 1000);
  return {
    progress: startProgress + (startVelocity * (decay - 1)) / DECELERATION_SCALE,
    velocity: startVelocity * decay,
  };
}

function appleDestination(startProgress: number, startVelocity: number) {
  "worklet";
  return startProgress - startVelocity / DECELERATION_SCALE;
}

function appleDuration(startProgress: number, startVelocity: number, width: number) {
  "worklet";
  const travel = Math.abs(appleDestination(startProgress, startVelocity) - startProgress);
  const epsilon = REST_EPSILON_PT / Math.max(1, width);
  if (travel <= epsilon) return 0;
  return Math.log(epsilon / travel) / DECELERATION_SCALE;
}

function appleTimeToEdge(
  startProgress: number,
  startVelocity: number,
  edge: number,
) {
  "worklet";
  const distance = edge - startProgress;
  if (startVelocity === 0 || distance * startVelocity <= 0) return -1;

  const destination = appleDestination(startProgress, startVelocity);
  if (
    (startVelocity > 0 && destination < edge) ||
    (startVelocity < 0 && destination > edge)
  ) {
    return -1;
  }

  const remaining = (distance * DECELERATION_SCALE) / startVelocity + 1;
  if (remaining <= 0) return -1;
  return Math.log(remaining) / DECELERATION_SCALE;
}

type ScrubInertiaConfig = {
  velocity: number;
  rubberBand: boolean;
  width: number;
};

type ScrubInertiaAnimation = {
  current: number;
  velocity: number;
  lastTimestamp: number;
  startTimestamp: number;
  startProgress: number;
  startVelocity: number;
  width: number;
  phase: number;
  onStart: (
    animation: ScrubInertiaAnimation,
    value: number,
    now: number,
  ) => void;
  onFrame: (animation: ScrubInertiaAnimation, now: number) => boolean;
  callback?: AnimationCallback;
};

function springTowardEdge(
  animation: ScrubInertiaAnimation,
  edge: number,
  dt: number,
) {
  "worklet";

  let progress = animation.current;
  let velocity = animation.velocity;
  let displacement = progress - edge;
  const wasOverscrolled =
    (edge === 0 && progress < 0) || (edge === 1 && progress > 1);

  if (displacement > MAX_OVERSCROLL) {
    progress = edge + MAX_OVERSCROLL;
    displacement = MAX_OVERSCROLL;
    if (velocity > 0) velocity = 0;
  } else if (displacement < -MAX_OVERSCROLL) {
    progress = edge - MAX_OVERSCROLL;
    displacement = -MAX_OVERSCROLL;
    if (velocity < 0) velocity = 0;
  }

  const acceleration =
    -EDGE_STIFFNESS * displacement - EDGE_DAMPING * velocity;
  velocity += acceleration * dt;
  progress += velocity * dt;

  const returned =
    wasOverscrolled &&
    ((edge === 0 && progress >= 0) || (edge === 1 && progress <= 1));
  const settled =
    Math.abs(progress - edge) < REST_DISPLACEMENT &&
    Math.abs(velocity) < REST_VELOCITY;

  if (returned || settled) {
    animation.current = edge;
    animation.velocity = 0;
    return true;
  }

  animation.current = progress;
  animation.velocity = velocity;
  return false;
}

function withScrubInertia(
  config: ScrubInertiaConfig,
  callback?: AnimationCallback,
): number {
  "worklet";

  return defineAnimation<ScrubInertiaAnimation>(0, () => {
    "worklet";

    return {
      current: 0,
      velocity: config.velocity,
      lastTimestamp: 0,
      startTimestamp: 0,
      startProgress: 0,
      startVelocity: config.velocity,
      width: config.width,
      phase: COAST_PHASE,
      callback,
      onStart: (animation, value, now) => {
        animation.current = value;
        animation.velocity = config.velocity;
        animation.lastTimestamp = now;
        animation.startTimestamp = now;
        animation.startProgress = value;
        animation.startVelocity = config.velocity;
        animation.width = config.width;
        animation.phase =
          value < 0 ||
          value > 1 ||
          (value <= 0 && config.velocity < 0) ||
          (value >= 1 && config.velocity > 0)
            ? SPRING_PHASE
            : COAST_PHASE;
      },
      onFrame: (animation, now) => {
        const dt = Math.min(
          Math.max(now - animation.lastTimestamp, 0) / 1000,
          MAX_FRAME_DT,
        );
        animation.lastTimestamp = now;
        if (dt === 0) return false;

        if (animation.phase === SPRING_PHASE) {
          const edge = animation.current < 0.5 ? 0 : 1;
          if (!config.rubberBand) {
            animation.current = edge;
            animation.velocity = 0;
            return true;
          }
          return springTowardEdge(animation, edge, dt);
        }

        const elapsed = Math.max(0, (now - animation.startTimestamp) / 1000);
        const toward =
          animation.startVelocity > 0 ? 1 : animation.startVelocity < 0 ? 0 : -1;

        if (toward !== -1) {
          const hitIn = appleTimeToEdge(
            animation.startProgress,
            animation.startVelocity,
            toward,
          );
          if (hitIn >= 0 && hitIn <= elapsed) {
            const atEdge = appleCoast(
              animation.startProgress,
              animation.startVelocity,
              hitIn,
            );
            animation.current = toward;
            animation.velocity = atEdge.velocity;
            animation.phase = SPRING_PHASE;

            if (!config.rubberBand) {
              animation.velocity = 0;
              return true;
            }

            return springTowardEdge(
              animation,
              toward,
              Math.min(elapsed - hitIn, MAX_FRAME_DT),
            );
          }
        }

        const destination = appleDestination(
          animation.startProgress,
          animation.startVelocity,
        );
        const duration = appleDuration(
          animation.startProgress,
          animation.startVelocity,
          animation.width,
        );

        if (elapsed >= duration) {
          animation.current = destination;
          animation.velocity = 0;
          return true;
        }

        const next = appleCoast(
          animation.startProgress,
          animation.startVelocity,
          elapsed,
        );
        animation.current = next.progress;
        animation.velocity = next.velocity;
        return false;
      },
    };
  }) as unknown as number;
}

function formatClock(seconds: number, durationSec: number) {
  const duration = Number.isFinite(durationSec) ? Math.max(0, durationSec) : 0;
  const position = Number.isFinite(seconds) ? seconds : 0;
  const total = Math.max(0, Math.min(duration, Math.floor(position)));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export type ProgressBarBehavior = Readonly<{
  inertia?: boolean;
  rubberBand?: boolean;
  haptics?: boolean;
}>;

export type ProgressBarProps = {
  progress: number;
  positionSec: number;
  durationSec: number;
  /** In place of the length, while it is not known. */
  durationText?: string;
  label: string;
  onProgressChange: (progress: number) => void;
  onInteractionChange?: (active: boolean) => void;
  behavior?: ProgressBarBehavior;
  disabled?: boolean;
  accessibilityStep?: number;
};

type MotionPhase = "idle" | "dragging" | "settling";

type MotionOptions = Pick<
  ProgressBarProps,
  | "progress"
  | "onProgressChange"
  | "onInteractionChange"
  | "behavior"
  | "disabled"
  | "accessibilityStep"
>;

function useProgressMotion({
  progress,
  onProgressChange,
  onInteractionChange,
  behavior,
  disabled = false,
  accessibilityStep = DEFAULT_ACCESSIBILITY_STEP,
}: MotionOptions) {
  const inertia = behavior?.inertia ?? true;
  const rubberBandEnabled = behavior?.rubberBand ?? true;
  const haptics = behavior?.haptics ?? true;

  const callbacks = useRef({ onProgressChange, onInteractionChange });
  callbacks.current = { onProgressChange, onInteractionChange };

  const phase = useRef<MotionPhase>("idle");
  const current = useRef(clamp01(progress));

  const width = useSharedValue(1);
  const drawerDrag = use(SideDrawerContext)?.dragRef;
  const motionProgress = useSharedValue(clamp01(progress));
  const dragStart = useSharedValue(clamp01(progress));
  const interaction = useSharedValue(0);
  const dragging = useSharedValue(false);
  const liveSync = useSharedValue(false);
  const lastEdge = useSharedValue(0);

  const [a11yNow, setA11yNow] = useState(
    Math.round(clamp01(progress) * 100),
  );

  const emitProgress = useCallback((next: number) => {
    const value = clamp01(next);
    current.current = value;
    callbacks.current.onProgressChange(value);
  }, []);

  const begin = useCallback((value: number, withHaptic: boolean) => {
    phase.current = "dragging";
    current.current = value;
    setA11yNow(Math.round(value * 100));
    callbacks.current.onInteractionChange?.(true);

    if (withHaptic) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const release = useCallback((value: number, _settling: boolean) => {
    phase.current = "settling";
    current.current = value;
    setA11yNow(Math.round(value * 100));
    callbacks.current.onInteractionChange?.(false);
  }, []);

  const finish = useCallback((value: number) => {
    const next = clamp01(value);
    phase.current = "idle";
    current.current = next;
    setA11yNow(Math.round(next * 100));
    callbacks.current.onProgressChange(next);
  }, []);

  const edgeHaptic = useCallback(() => {
    void Haptics.selectionAsync();
  }, []);

  useEffect(() => {
    if (phase.current !== "idle") return;

    const next = clamp01(progress);
    if (Math.abs(next - current.current) < 1e-6) {
      current.current = next;
      return;
    }

    current.current = next;
    setA11yNow(Math.round(next * 100));
    motionProgress.value = withTiming(next, {
      duration: PLAYBACK_SYNC_MS,
      easing: Easing.linear,
    });
  }, [motionProgress, progress]);

  // The rail stays fully UI-thread driven. JS only receives the clamped seek value.
  useAnimatedReaction(
    () => (liveSync.value ? clamp01(motionProgress.value) : null),
    (next, previous) => {
      if (next === null || next === previous) return;
      runOnJS(emitProgress)(next);
    },
  );

  const trackStyle = useAnimatedStyle(() => {
    const safeWidth = Math.max(1, width.value);
    const clamped = clamp01(motionProgress.value);
    const rawOvershoot = (motionProgress.value - clamped) * safeWidth;
    const edgeOffset = rubberBandEnabled
      ? rubberBand(rawOvershoot, safeWidth)
      : 0;
    const stretch = Math.abs(edgeOffset);

    const pressHeight =
      TRACK_HEIGHT + (TRACK_HEIGHT_ACTIVE - TRACK_HEIGHT) * interaction.value;
    const thinAmount =
      stretch <= 0
        ? 0
        : Math.min(1, stretch / (safeWidth * MAX_STRETCH_RATIO));
    const height = Math.max(
      TRACK_HEIGHT * (1 - MAX_EDGE_THINNING),
      pressHeight * (1 - MAX_EDGE_THINNING * thinAmount),
    );

    return {
      height,
      width: stretch > 0 ? safeWidth + stretch : "100%",
      borderRadius: height / 2,
      transform: [{ translateX: edgeOffset < 0 ? -stretch : 0 }],
    };
  });

  const fillStyle = useAnimatedStyle(() => ({
    width: `${clamp01(motionProgress.value) * 100}%`,
  }));

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(!disabled)
        // Scrubbing to the right does not open the sidebar behind the screen.
        .blocksExternalGesture(...(drawerDrag ? [drawerDrag] : []))
        .activeOffsetX([-1, 1])
        .failOffsetY([-18, 18])
        .onStart(() => {
          cancelAnimation(motionProgress);

          const value = clamp01(motionProgress.value);
          motionProgress.value = value;
          dragStart.value = value;
          dragging.value = true;
          liveSync.value = true;
          lastEdge.value = 0;
          interaction.value = withTiming(1, {
            duration: INTERACTION_EASE_IN_MS,
            easing: easeOutCubic,
          });

          runOnJS(begin)(value, haptics);
        })
        .onUpdate((event) => {
          const raw =
            dragStart.value + event.translationX / Math.max(1, width.value);
          const edge = raw < 0 ? -1 : raw > 1 ? 1 : 0;

          motionProgress.value = constrainProgress(raw, rubberBandEnabled);

          if (haptics && edge !== 0 && edge !== lastEdge.value) {
            runOnJS(edgeHaptic)();
          }
          lastEdge.value = edge;
        })
        .onEnd((event) => {
          const raw = motionProgress.value;
          const value = clamp01(raw);
          const overscrolled = raw < 0 || raw > 1;
          const velocity = event.velocityX / Math.max(1, width.value);
          const flinging =
            inertia && Math.abs(event.velocityX) >= MIN_FLING_VELOCITY_PX_S;
          const shouldSettle = overscrolled || flinging;

          dragging.value = false;
          lastEdge.value = 0;
          interaction.value = withTiming(0, {
            duration: INTERACTION_EASE_OUT_MS,
            easing: easeOutCubic,
          });
          runOnJS(release)(value, shouldSettle);

          if (!shouldSettle) {
            liveSync.value = false;
            runOnJS(finish)(value);
            return;
          }

          motionProgress.value = withScrubInertia(
            {
              velocity,
              rubberBand: rubberBandEnabled,
              width: Math.max(1, width.value),
            },
            (finished, finalValue) => {
              if (!finished) return;
              const finalProgress = clamp01(
                Number(finalValue ?? motionProgress.value),
              );
              liveSync.value = false;
              runOnJS(finish)(finalProgress);
            },
          );
        })
        .onFinalize((_, success) => {
          if (success || !dragging.value) return;

          const raw = motionProgress.value;
          const value = clamp01(raw);
          dragging.value = false;
          lastEdge.value = 0;
          interaction.value = withTiming(0, {
            duration: INTERACTION_EASE_OUT_MS,
            easing: easeOutCubic,
          });

          if (raw >= 0 && raw <= 1) {
            runOnJS(release)(value, false);
            liveSync.value = false;
            runOnJS(finish)(value);
            return;
          }

          runOnJS(release)(value, true);
          motionProgress.value = withScrubInertia(
            {
              velocity: 0,
              rubberBand: rubberBandEnabled,
              width: Math.max(1, width.value),
            },
            (finished) => {
              if (!finished) return;
              liveSync.value = false;
              runOnJS(finish)(value);
            },
          );
        }),
    [
      begin,
      disabled,
      drawerDrag,
      dragStart,
      dragging,
      edgeHaptic,
      finish,
      haptics,
      inertia,
      interaction,
      lastEdge,
      liveSync,
      motionProgress,
      release,
      rubberBandEnabled,
      width,
    ],
  );

  const onLayout = useCallback(
    (event: LayoutChangeEvent) => {
      width.value = Math.max(1, event.nativeEvent.layout.width);
    },
    [width],
  );

  const adjustAccessibility = useCallback(
    (direction: 1 | -1) => {
      if (disabled) return;

      const step = Math.max(0.001, Math.min(1, accessibilityStep));
      const next = clamp01(current.current + direction * step);
      current.current = next;
      setA11yNow(Math.round(next * 100));
      callbacks.current.onProgressChange(next);

      if (haptics) void Haptics.selectionAsync();
    },
    [accessibilityStep, disabled, haptics],
  );

  return {
    a11yNow,
    adjustAccessibility,
    fillStyle,
    onLayout,
    panGesture,
    trackStyle,
  };
}

export function ProgressBar({
  progress,
  positionSec,
  durationSec,
  durationText,
  label,
  onProgressChange,
  onInteractionChange,
  behavior,
  disabled = false,
  accessibilityStep = DEFAULT_ACCESSIBILITY_STEP,
}: ProgressBarProps) {
  const motion = useProgressMotion({
    progress,
    onProgressChange,
    onInteractionChange,
    behavior,
    disabled,
    accessibilityStep,
  });

  return (
    <ZStack
      alignment="topLeading"
      modifiers={[flexLeading, frame({ minWidth: 0, maxWidth: Infinity })]}
    >
      <VStack
        spacing={space.sm}
        modifiers={[flexLeading, frame({ minWidth: 0, maxWidth: Infinity })]}
      >
        <Group
          modifiers={[
            frame({ height: TRACK_HEIGHT_ACTIVE }),
          ]}
        >
          <RNHostView>
            <View pointerEvents="none" style={styles.trackHost}>
              <Animated.View
                style={[
                  styles.track,
                  { backgroundColor: color.tertiaryFill },
                  motion.trackStyle,
                ]}
              >
                <Animated.View
                  style={[
                    styles.fill,
                    { backgroundColor: color.tint },
                    motion.fillStyle,
                  ]}
                />
              </Animated.View>
            </View>
          </RNHostView>
        </Group>

        <HStack alignment="center" modifiers={[frame({ maxWidth: Infinity })]}>
          <Text
            modifiers={[
              fontStyle("caption2", { design: "monospaced" }),
              fg.secondary,
            ]}
          >
            {formatClock(positionSec, durationSec)}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              fontStyle("caption2", { design: "monospaced" }),
              fg.secondary,
            ]}
          >
            {durationText ?? formatClock(durationSec, durationSec)}
          </Text>
        </HStack>
      </VStack>

      <Group
        modifiers={[frame({ height: HITBOX_HEIGHT })]}
      >
        <RNHostView>
          <GestureHandlerRootView style={styles.gestureRoot}>
            <GestureDetector gesture={motion.panGesture}>
              <View
                accessibilityActions={[
                  { name: "increment" },
                  { name: "decrement" },
                ]}
                accessibilityLabel={label}
                accessibilityRole="adjustable"
                accessibilityState={{ disabled }}
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: motion.a11yNow,
                  text: `${motion.a11yNow}%`,
                }}
                onAccessibilityAction={(event) => {
                  if (event.nativeEvent.actionName === "increment") {
                    motion.adjustAccessibility(1);
                  } else if (event.nativeEvent.actionName === "decrement") {
                    motion.adjustAccessibility(-1);
                  }
                }}
                onLayout={motion.onLayout}
                style={styles.hitbox}
              />
            </GestureDetector>
          </GestureHandlerRootView>
        </RNHostView>
      </Group>
    </ZStack>
  );
}

const styles = StyleSheet.create({
  gestureRoot: {
    flex: 1,
  },
  hitbox: {
    flex: 1,
  },
  trackHost: {
    flex: 1,
    alignItems: "flex-start",
    justifyContent: "center",
    overflow: "visible",
  },
  track: {
    width: "100%",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
});
