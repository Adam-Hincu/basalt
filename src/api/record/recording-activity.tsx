import {
  Button,
  HStack,
  Image,
  RoundedRectangle,
  Spacer,
  Text,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  activityBackgroundTint,
  aspectRatio,
  buttonStyle,
  contentShape,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  resizable,
  shapes,
  strokeBorder,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

import type { liveActivity } from "@/constants/tokens";

export type RecordingActivityProps = {
  iconUri?: string;
  logoUri?: string;
  /** "Recording" or "Paused". */
  status: string;
  paused: boolean;
  /** When it would have started without pauses, in ms. The system counts on. */
  startedAt: number;
  /** Shown while paused, when nothing counts. */
  elapsed: string;
  /** An hour or more, so the time needs another two digits. */
  long: boolean;
  stopLabel: string;
  stopTarget: string;
  /** The layout runs in the widget's process, which cannot import tokens. */
  style: typeof liveActivity;
};

/**
 * Lock Screen and Dynamic Island while recording: one row, with the icon, the
 * time, and a stop button. Pausing is for the app.
 */
const RecordingActivity = (
  props: RecordingActivityProps,
  _environment: LiveActivityEnvironment,
) => {
  "widget";

  const { paused, long, style } = props;
  const day = 24 * 60 * 60 * 1000;

  const square = (size: number) => frame({ width: size, height: size });

  const image = (uri: string | undefined, size: number) =>
    uri ? (
      <Image
        uiImage={uri}
        modifiers={[
          resizable(),
          aspectRatio({ ratio: 1, contentMode: "fit" }),
          square(size),
        ]}
      />
    ) : null;

  // A running timer takes all the width it can get, so it needs a fixed one.
  const time = (size: number, width: number) => {
    const modifiers = [
      font({ size, weight: "medium" }),
      monospacedDigit(),
      lineLimit(1),
      foregroundStyle(paused ? style.secondaryLabel : style.record),
      multilineTextAlignment("trailing"),
      frame({ width, alignment: "trailing" }),
    ];
    return paused ? (
      <Text modifiers={modifiers}>{props.elapsed}</Text>
    ) : (
      <Text
        timerInterval={{
          lower: new Date(props.startedAt),
          upper: new Date(props.startedAt + day),
        }}
        countsDown={false}
        modifiers={modifiers}
      />
    );
  };

  const stop = () => (
    <Button
      target={props.stopTarget}
      onPress={() => props}
      modifiers={[buttonStyle("plain"), accessibilityLabel(props.stopLabel)]}
    >
      <ZStack
        alignment="center"
        modifiers={[
          square(style.stop),
          strokeBorder({
            content: style.label,
            style: { lineWidth: style.stopRing },
            shape: "circle",
          }),
          contentShape(shapes.circle()),
        ]}
      >
        <RoundedRectangle
          cornerRadius={style.stopIconRadius}
          modifiers={[foregroundStyle(style.record), square(style.stopIcon)]}
        />
      </ZStack>
    </Button>
  );

  const row = (around: Parameters<typeof padding>[0]) => (
    <HStack
      alignment="center"
      spacing={style.gap}
      modifiers={[
        padding(around),
        activityBackgroundTint(style.background),
      ]}
    >
      {image(props.iconUri, style.icon)}
      <Text
        modifiers={[
          font({ textStyle: "headline" }),
          foregroundStyle(style.label),
          lineLimit(1),
        ]}
      >
        {props.status}
      </Text>
      <Spacer />
      {time(style.time, long ? style.timeWidthLong : style.timeWidth)}
      {stop()}
    </HStack>
  );

  return {
    banner: row({ all: style.padding }),
    bannerSmall: row({ all: style.padding }),
    // All of it under the camera, which would cut the time in two.
    expandedBottom: row({
      top: style.expandedTop,
      horizontal: style.expandedSide,
    }),
    compactLeading: image(props.logoUri, style.compactIcon),
    compactTrailing: time(
      style.compactTime,
      long ? style.compactTimeWidthLong : style.compactTimeWidth,
    ),
    minimal: image(props.logoUri, style.compactIcon),
  };
};

export default createLiveActivity<RecordingActivityProps>(
  "BasaltRecording",
  RecordingActivity,
);
