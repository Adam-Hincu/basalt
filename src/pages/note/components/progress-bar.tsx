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
import {
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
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
  const widthRef = useRef(1);
  const scrubbingRef = useRef(false);
  const dragOriginReadyRef = useRef(false);
  const originPageXRef = useRef(0);
  const originProgressRef = useRef(clamp01(progress));
  const lastHapticPercentRef = useRef(Math.round(clamp01(progress) * 100));
  const fillProgress = useSharedValue(clamp01(progress));
  const trackHeight = useSharedValue<number>(TRACK_HEIGHT);
  const [a11yNow, setA11yNow] = useState(Math.round(clamp01(progress) * 100));

  const elapsedSec = Math.floor(positionSec);
  const elapsedLabel = formatClock(positionSec, durationSec);
  const durationLabel = formatClock(durationSec, durationSec);

  useEffect(() => {
    if (scrubbingRef.current) {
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

  const lockToVisualProgress = () => {
    cancelAnimation(fillProgress);
    const current = clamp01(fillProgress.value);
    fillProgress.value = current;
    originProgressRef.current = current;
    lastHapticPercentRef.current = Math.round(current * 100);
    setA11yNow(Math.round(current * 100));
    onProgressChange(current);
    return current;
  };

  const applyRelative = (pageX: number, haptic: boolean) => {
    const delta = (pageX - originPageXRef.current) / widthRef.current;
    const next = clamp01(originProgressRef.current + delta);
    const percent = Math.round(next * 100);
    fillProgress.value = next;
    setA11yNow(percent);
    onProgressChange(next);

    if (haptic && percent !== lastHapticPercentRef.current) {
      lastHapticPercentRef.current = percent;
      void Haptics.selectionAsync();
    }
  };

  const onGrant = () => {
    scrubbingRef.current = true;
    dragOriginReadyRef.current = false;
    lockToVisualProgress();
    trackHeight.value = withTiming(TRACK_HEIGHT_ACTIVE, {
      duration: THICKNESS_EASE_MS,
      easing: Easing.out(Easing.cubic),
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onInteractionChange?.(true);
  };

  const onMove = (event: GestureResponderEvent) => {
    if (!scrubbingRef.current) {
      return;
    }
    const pageX = event.nativeEvent.pageX;
    if (!dragOriginReadyRef.current) {
      dragOriginReadyRef.current = true;
      originPageXRef.current = pageX;
      return;
    }
    applyRelative(pageX, true);
  };

  const onRelease = () => {
    if (!scrubbingRef.current) {
      return;
    }
    scrubbingRef.current = false;
    trackHeight.value = withTiming(TRACK_HEIGHT, {
      duration: THICKNESS_EASE_MS,
      easing: Easing.out(Easing.cubic),
    });
    onInteractionChange?.(false);
  };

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
          <View
            accessibilityLabel={label}
            accessibilityRole="adjustable"
            accessibilityValue={{
              min: 0,
              max: 100,
              now: a11yNow,
            }}
            onLayout={(event: LayoutChangeEvent) => {
              widthRef.current = Math.max(1, event.nativeEvent.layout.width);
            }}
            onStartShouldSetResponder={() => true}
            onMoveShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={onGrant}
            onResponderMove={onMove}
            onResponderRelease={onRelease}
            onResponderTerminate={onRelease}
            style={{
              flex: 1,
              width: "100%",
            }}
          />
        </RNHostView>
      </Group>
    </ZStack>
  );
}
