import { color, fg, fontStyle, space } from "@/constants/tokens";
import {
  Group,
  HStack,
  RNHostView,
  Spacer,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  contentTransition,
  frame,
  layoutPriority,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { View, type LayoutChangeEvent } from "react-native";
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from "react-native-gesture-handler";
import Animated, {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

function clamp01(value: number) {
  "worklet";
  return Math.min(1, Math.max(0, value));
}

function projectDistance(
  initialVelocity: number,
  decelerationRate: number,
) {
  "worklet";
  // UIScrollView deceleration rates are specified per millisecond.
  return (-initialVelocity / 1000) / Math.log(decelerationRate);
}

function formatClock(seconds: number, durationSec: number) {
  const total = Math.max(0, Math.min(durationSec, Math.floor(seconds)));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

/** Slightly thicker than a ProgressView hairline; capsule ends. */
const TRACK_HEIGHT = space.sm;
/** Expands while scrubbing for a clearer drag affordance. */
const TRACK_HEIGHT_ACTIVE = space.md;
/** Match player tick so playback advances without visible steps. */
const PLAYBACK_EASE_MS = 100;
const THICKNESS_EASE_MS = 240;
/** `UIScrollView.DecelerationRate.fast` feels closer to a direct control than `.normal`. */
const APPLE_GESTURE_DECELERATION_RATE = 0.99;
const RELEASE_VELOCITY_THRESHOLD = 25;
const RELEASE_SETTLE_MS = 180;
const RELEASE_SETTLE_MS_RANGE = 140;
const RELEASE_MIN_TRAVEL = 0.003;

export type ProgressBarProps = {
  progress: number;
  positionSec: number;
  durationSec: number;
  label: string;
  onProgressChange: (progress: number) => void;
  onInteractionChange?: (active: boolean) => void;
};

export function ProgressBar({
  progress,
  positionSec,
  durationSec,
  label,
  onProgressChange,
  onInteractionChange,
}: ProgressBarProps) {
  const scrubbingRef = useRef(false);
  const decayingRef = useRef(false);
  const lastHapticPercentRef = useRef(Math.round(clamp01(progress) * 100));
  const width = useSharedValue(1);
  const fillProgress = useSharedValue(clamp01(progress));
  const dragStartProgress = useSharedValue(clamp01(progress));
  const settleActive = useSharedValue(false);
  const trackHeight = useSharedValue<number>(TRACK_HEIGHT);
  const [a11yNow, setA11yNow] = useState(Math.round(clamp01(progress) * 100));

  const elapsedSec = Math.floor(positionSec);
  const elapsedLabel = formatClock(positionSec, durationSec);
  const durationLabel = formatClock(durationSec, durationSec);

  useEffect(() => {
    if (scrubbingRef.current || decayingRef.current) {
      return;
    }
    const next = clamp01(progress);
    setA11yNow(Math.round(next * 100));
    fillProgress.value = withTiming(next, {
      duration: PLAYBACK_EASE_MS,
      easing: Easing.linear,
    });
  }, [fillProgress, progress]);

  const trackStyle = useAnimatedStyle(() => ({
    height: trackHeight.value,
    borderRadius: trackHeight.value / 2,
  }));

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fillProgress.value * 100}%`,
    borderRadius: trackHeight.value / 2,
  }));

  const syncProgress = (next: number, haptic: boolean) => {
    const percent = Math.round(next * 100);
    setA11yNow(percent);
    onProgressChange(next);

    if (haptic && percent !== lastHapticPercentRef.current) {
      lastHapticPercentRef.current = percent;
      void Haptics.selectionAsync();
    }
  };

  const beginScrub = (current: number) => {
    scrubbingRef.current = true;
    decayingRef.current = false;
    lastHapticPercentRef.current = Math.round(current * 100);
    setA11yNow(Math.round(current * 100));
    onProgressChange(current);
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onInteractionChange?.(true);
  };

  const releaseScrub = (decaying: boolean) => {
    scrubbingRef.current = false;
    decayingRef.current = decaying;
    trackHeight.value = withTiming(TRACK_HEIGHT, {
      duration: THICKNESS_EASE_MS,
      easing: Easing.out(Easing.cubic),
    });
    onInteractionChange?.(false);
  };

  const finishDecay = (next: number) => {
    decayingRef.current = false;
    settleActive.value = false;
    syncProgress(next, false);
  };

  useAnimatedReaction(
    () => (settleActive.value ? fillProgress.value : null),
    (next, previous) => {
      if (next === null || next === previous) {
        return;
      }
      runOnJS(syncProgress)(clamp01(next), false);
    },
  );

  const panGesture = Gesture.Pan()
    .onBegin(() => {
      cancelAnimation(fillProgress);
      const current = clamp01(fillProgress.value);
      fillProgress.value = current;
      dragStartProgress.value = current;
      settleActive.value = false;
      trackHeight.value = withTiming(TRACK_HEIGHT_ACTIVE, {
        duration: THICKNESS_EASE_MS,
        easing: Easing.out(Easing.cubic),
      });
      runOnJS(beginScrub)(current);
    })
    .onChange((event) => {
      const next = clamp01(
        dragStartProgress.value + event.translationX / width.value,
      );
      fillProgress.value = next;
      runOnJS(syncProgress)(next, true);
    })
    .onEnd((event) => {
      const current = clamp01(fillProgress.value);
      const shouldDecay =
        Math.abs(event.velocityX) >= RELEASE_VELOCITY_THRESHOLD && current > 0 && current < 1;

      runOnJS(releaseScrub)(shouldDecay);

      if (!shouldDecay) {
        runOnJS(finishDecay)(current);
        return;
      }

      const projectedPixels = projectDistance(
        event.velocityX,
        APPLE_GESTURE_DECELERATION_RATE,
      );
      const target = clamp01(current + projectedPixels / width.value);
      const travel = Math.abs(target - current);

      if (travel < RELEASE_MIN_TRAVEL) {
        runOnJS(finishDecay)(current);
        return;
      }

      const duration =
        RELEASE_SETTLE_MS +
        Math.round(
          Math.min(
            RELEASE_SETTLE_MS_RANGE,
            travel * 1000,
          ),
        );

      settleActive.value = true;
      fillProgress.value = withTiming(
        target,
        {
          duration,
          easing: Easing.out(Easing.cubic),
        },
        (finished, currentValue) => {
          if (!finished) {
            return;
          }
          runOnJS(finishDecay)(clamp01(Number(currentValue ?? fillProgress.value)));
        },
      );
    })
    .onFinalize((_, success) => {
      // Tap / cancelled pan never reaches onEnd — shrink and clear scrub state.
      if (success) {
        return;
      }
      const current = clamp01(fillProgress.value);
      runOnJS(releaseScrub)(false);
      runOnJS(finishDecay)(current);
    });

  return (
    <ZStack modifiers={[frame({ maxWidth: Infinity })]}>
      <VStack
        spacing={space.sm}
        modifiers={[frame({ maxWidth: Infinity }), layoutPriority(1)]}
      >
        <Group
          modifiers={[
            frame({ maxWidth: Infinity, height: TRACK_HEIGHT_ACTIVE }),
          ]}
        >
          <RNHostView>
            <View
              style={{
                flex: 1,
                justifyContent: "center",
              }}
            >
              <Animated.View
                style={[
                  {
                    width: "100%",
                    overflow: "hidden",
                    backgroundColor: color.tertiaryFill,
                  },
                  trackStyle,
                ]}
              >
                <Animated.View
                  style={[
                    {
                      height: "100%",
                      backgroundColor: color.tint,
                    },
                    fillStyle,
                  ]}
                />
              </Animated.View>
            </View>
          </RNHostView>
        </Group>
        <HStack
          alignment="center"
          modifiers={[frame({ maxWidth: Infinity })]}
        >
          <Text
            modifiers={[
              fontStyle("caption2", { design: "monospaced" }),
              fg.secondary,
              contentTransition("numericText"),
              animation(Animation.default, elapsedSec),
            ]}
          >
            {elapsedLabel}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              fontStyle("caption2", { design: "monospaced" }),
              fg.secondary,
            ]}
          >
            {durationLabel}
          </Text>
        </HStack>
      </VStack>
      <Group modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}>
        <RNHostView>
          <GestureHandlerRootView
            style={{
              flex: 1,
              width: "100%",
            }}
          >
            <GestureDetector gesture={panGesture}>
              <View
                accessibilityLabel={label}
                accessibilityRole="adjustable"
                accessibilityValue={{
                  min: 0,
                  max: 100,
                  now: a11yNow,
                }}
                onLayout={(event: LayoutChangeEvent) => {
                  const nextWidth = Math.max(1, event.nativeEvent.layout.width);
                  width.value = nextWidth;
                }}
                style={{
                  flex: 1,
                  width: "100%",
                }}
              />
            </GestureDetector>
          </GestureHandlerRootView>
        </RNHostView>
      </Group>
    </ZStack>
  );
}
