import { color, space } from "@/constants/tokens";
import { Group, RNHostView } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import { useEffect, useRef, useState } from "react";
import {
  View,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

/** Slightly thicker than a ProgressView hairline; capsule ends. */
const TRACK_HEIGHT = space.sm;
const TRACK_RADIUS = TRACK_HEIGHT / 2;
/** Extra touch target outside the track — does not affect layout padding. */
const HIT_SLOP = space.md;

export type ProgressBarProps = {
  progress: number;
  label: string;
  onProgressChange: (progress: number) => void;
  onInteractionChange?: (active: boolean) => void;
};

export function ProgressBar({
  progress,
  label,
  onProgressChange,
  onInteractionChange,
}: ProgressBarProps) {
  const widthRef = useRef(1);
  const scrubbingRef = useRef(false);
  const [display, setDisplay] = useState(clamp01(progress));

  useEffect(() => {
    if (scrubbingRef.current) {
      return;
    }
    setDisplay(clamp01(progress));
  }, [progress]);

  const progressFromEvent = (event: GestureResponderEvent) =>
    clamp01(event.nativeEvent.locationX / widthRef.current);

  const apply = (event: GestureResponderEvent) => {
    const next = progressFromEvent(event);
    setDisplay(next);
    onProgressChange(next);
  };

  const onGrant = (event: GestureResponderEvent) => {
    scrubbingRef.current = true;
    onInteractionChange?.(true);
    apply(event);
  };

  const onMove = (event: GestureResponderEvent) => {
    if (!scrubbingRef.current) {
      return;
    }
    apply(event);
  };

  const onRelease = () => {
    if (!scrubbingRef.current) {
      return;
    }
    scrubbingRef.current = false;
    onInteractionChange?.(false);
  };

  return (
    <Group modifiers={[frame({ maxWidth: Infinity, height: TRACK_HEIGHT })]}>
      <RNHostView>
        <View
          accessibilityLabel={label}
          accessibilityRole="adjustable"
          accessibilityValue={{
            min: 0,
            max: 100,
            now: Math.round(display * 100),
          }}
          hitSlop={{
            top: HIT_SLOP,
            bottom: HIT_SLOP,
            left: 0,
            right: 0,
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
            justifyContent: "center",
          }}
        >
          <View
            style={{
              height: TRACK_HEIGHT,
              width: "100%",
              overflow: "hidden",
              borderRadius: TRACK_RADIUS,
              backgroundColor: color.tertiaryFill,
            }}
          >
            <View
              style={{
                height: "100%",
                width: `${display * 100}%`,
                backgroundColor: color.tint,
                borderRadius: TRACK_RADIUS,
              }}
            />
          </View>
        </View>
      </RNHostView>
    </Group>
  );
}
