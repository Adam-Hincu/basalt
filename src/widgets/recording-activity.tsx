import {
  Button,
  HStack,
  Image,
  Spacer,
  Text,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  fixedSize,
  font,
  foregroundStyle,
  imageScale,
  labelStyle,
  monospacedDigit,
  padding,
  symbolEffect,
  tint,
} from "@expo/ui/swift-ui/modifiers";
import {
  createLiveActivity,
  type LiveActivityEnvironment,
} from "expo-widgets";

export const RECORDING_ACTIVITY_NAME = "RecordingActivity";
export const RECORDING_ACTIVITY_STOP_TARGET = "stop";

export type RecordingActivityProps = {
  startedAt: number;
  title: string;
  stopLabel: string;
  accent: string;
  reducedAccent: string;
};

const RecordingActivityLayout = (
  props: RecordingActivityProps,
  environment: LiveActivityEnvironment,
) => {
  "widget";

  const accent = environment.isLuminanceReduced ? props.reducedAccent : props.accent;
  const accentStyle = foregroundStyle(accent);
  const startedAt = new Date(props.startedAt);
  const pulse = environment.isLuminanceReduced
    ? []
    : [
        symbolEffect(
          {
            effect: "variableColor",
            fillStyle: "iterative",
            playbackStyle: "nonReversing",
            inactiveLayers: "dim",
          },
          { options: { repeat: "continuous" } },
        ),
      ];
  const timerStyle = [
    font({ textStyle: "callout", weight: "semibold" }),
    monospacedDigit(),
    accentStyle,
    fixedSize({ horizontal: true, vertical: true }),
  ];

  const waveform = (scale: "small" | "medium") => (
    <Image
      systemName="waveform"
      color={accent}
      modifiers={[imageScale(scale), ...pulse]}
    />
  );

  const timer = (
    <Text date={startedAt} dateStyle="timer" modifiers={timerStyle} />
  );

  const stopButton = (
    <Button
      label={props.stopLabel}
      systemImage="stop.circle.fill"
      target="stop"
      modifiers={[
        labelStyle("iconOnly"),
        buttonStyle("plain"),
        imageScale("large"),
        tint(accent),
      ]}
    />
  );

  return {
    banner: (
      <HStack alignment="center" modifiers={[padding({ horizontal: "default" })]}>
        {waveform("medium")}
        {timer}
        <Spacer />
        {stopButton}
      </HStack>
    ),
    compactLeading: waveform("small"),
    compactTrailing: timer,
    minimal: waveform("small"),
    expandedLeading: waveform("medium"),
    expandedTrailing: (
      <HStack alignment="center">
        {timer}
        {stopButton}
      </HStack>
    ),
  };
};

export default createLiveActivity(
  RECORDING_ACTIVITY_NAME,
  RecordingActivityLayout,
);
