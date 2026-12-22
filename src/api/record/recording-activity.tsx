import { Button, Circle, HStack, Image, Spacer, Text, VStack, ZStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  activityBackgroundTint,
  buttonStyle,
  font,
  foregroundStyle,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  padding,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

import type { liveActivity } from "@/constants/tokens";

export type RecordingActivityProps = {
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
 * Lock Screen and Dynamic Island while recording. Always white on black, like
 * the island itself.
 */
const RecordingActivity = (
  props: RecordingActivityProps,
  _environment: LiveActivityEnvironment,
) => {
  "widget";

  const { paused, style } = props;
  const accent = paused ? style.secondaryLabel : style.record;
  const symbol = paused ? "pause.fill" : "mic.fill";
  const day = 24 * 60 * 60 * 1000;

  const time = (modifiers: NonNullable<Parameters<typeof Text>[0]["modifiers"]>) => {
    const all = [monospacedDigit(), lineLimit(1), ...modifiers];
    return paused ? (
      <Text modifiers={all}>{props.elapsed}</Text>
    ) : (
      <Text
        timerInterval={{
          lower: new Date(props.startedAt),
          upper: new Date(props.startedAt + day),
        }}
        countsDown={false}
        modifiers={all}
      />
    );
  };

  const badge = () => (
    <ZStack
      alignment="center"
      modifiers={[frame({ width: style.control, height: style.control })]}
    >
      <Circle modifiers={[foregroundStyle(accent)]} />
      <Image systemName={symbol} size={style.icon} color={style.label} />
    </ZStack>
  );

  const copy = () => (
    <VStack alignment="leading" spacing={0}>
      {time([
        font({ textStyle: "title2", weight: "semibold" }),
        foregroundStyle(style.label),
        multilineTextAlignment("leading"),
      ])}
      <Text
        modifiers={[
          font({ textStyle: "subheadline" }),
          foregroundStyle(style.secondaryLabel),
          lineLimit(1),
        ]}
      >
        {props.status}
      </Text>
    </VStack>
  );

  const stop = () => (
    <Button
      target={props.stopTarget}
      onPress={() => props}
      modifiers={[buttonStyle("plain"), accessibilityLabel(props.stopLabel)]}
    >
      <ZStack
        alignment="center"
        modifiers={[frame({ width: style.control, height: style.control })]}
      >
        <Circle modifiers={[foregroundStyle(style.controlFill)]} />
        <Image systemName="stop.fill" size={style.icon} color={style.record} />
      </ZStack>
    </Button>
  );

  const banner = () => (
    <HStack
      alignment="center"
      spacing={style.gap}
      modifiers={[
        padding({ all: style.padding }),
        activityBackgroundTint(style.background),
      ]}
    >
      {badge()}
      {copy()}
      <Spacer />
      {stop()}
    </HStack>
  );

  return {
    banner: banner(),
    bannerSmall: banner(),
    expandedLeading: badge(),
    expandedCenter: (
      <HStack modifiers={[padding({ leading: style.gap })]}>
        {copy()}
        <Spacer />
      </HStack>
    ),
    expandedTrailing: stop(),
    compactLeading: (
      <Image systemName={symbol} size={style.compactIcon} color={accent} />
    ),
    // A running timer takes all the width it can get, so it needs a fixed one.
    compactTrailing: time([
      font({ textStyle: "subheadline", weight: "semibold" }),
      foregroundStyle(accent),
      multilineTextAlignment("trailing"),
      frame({
        width: props.long ? style.compactTimeLong : style.compactTime,
        alignment: "trailing",
      }),
    ]),
    minimal: (
      <Image systemName={symbol} size={style.compactIcon} color={accent} />
    ),
  };
};

export default createLiveActivity<RecordingActivityProps>(
  "BasaltRecording",
  RecordingActivity,
);
