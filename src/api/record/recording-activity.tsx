import { Button, HStack, Image, Spacer, Text, VStack } from "@expo/ui/swift-ui";
import {
    buttonBorderShape,
    buttonStyle,
    font,
    foregroundStyle,
    frame,
    labelStyle,
    lineLimit,
    monospacedDigit,
    padding,
    tint,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type RecordingActivityProps = {
  /** "Recording" or "Paused". */
  subtitle: string;
  /** "Pause" or "Resume", for the expanded Dynamic Island. */
  toggleLabel: string;
  stopLabel: string;
  /** Epoch ms the timer counts from (now minus time already recorded). */
  timerStart: number;
  /** Epoch ms the timer is frozen at, or 0 while recording. */
  pausedAt: number;
};

/**
 * Built only from system pieces, like Voice Memos: a red waveform glyph, a
 * self-running timer and bordered buttons. Widget code runs in the extension,
 * so it cannot read app tokens; the colors are SwiftUI's named system colors.
 * Button targets must match `RECORDING_*_TARGET` in `recording-live.ts`.
 */
const RecordingActivity = (props: RecordingActivityProps, _environment: LiveActivityEnvironment) => {
  "widget";

  const paused = props.pausedAt > 0;
  const lower = new Date(props.timerStart);
  const upper = new Date(props.timerStart + 24 * 60 * 60 * 1000);
  const pauseTime = paused ? new Date(props.pausedAt) : undefined;
  const accent = paused ? "orange" : "red";

  const glyph = (size: number) =>
    paused ? (
      <Image systemName="pause.fill" size={size} color={accent} />
    ) : (
      <Image systemName="waveform" size={size} color={accent} />
    );

  const timer = (textStyle: "largeTitle" | "title2" | "caption", tinted: boolean) => (
    <Text
      timerInterval={{ lower, upper }}
      countsDown={false}
      pauseTime={pauseTime}
      modifiers={[
        font({ textStyle, weight: "semibold", design: "rounded" }),
        monospacedDigit(),
        foregroundStyle(tinted ? accent : "primary"),
        lineLimit(1),
      ]}
    />
  );

  const status = () => (
    <HStack alignment="center" spacing={6}>
      {glyph(13)}
      <Text modifiers={[font({ textStyle: "subheadline", weight: "semibold" }), foregroundStyle(accent), lineLimit(1)]}>
        {props.subtitle}
      </Text>
    </HStack>
  );

  const toggleButton = (withTitle: boolean) => (
    <Button
      target="recording-toggle"
      onPress={() => props}
      modifiers={[
        buttonStyle("bordered"),
        buttonBorderShape(withTitle ? "capsule" : "circle"),
        labelStyle(withTitle ? "titleAndIcon" : "iconOnly"),
        tint("gray"),
      ]}
    >
      <HStack alignment="center" spacing={6}>
        <Image systemName={paused ? "play.fill" : "pause.fill"} size={17} color="white" />
        {withTitle ? (
          <Text modifiers={[font({ textStyle: "body", weight: "semibold" }), foregroundStyle("white")]}>
            {props.toggleLabel}
          </Text>
        ) : null}
      </HStack>
    </Button>
  );

  const stopButton = (withTitle: boolean) => (
    <Button
      target="recording-stop"
      onPress={() => props}
      modifiers={[
        buttonStyle("borderedProminent"),
        buttonBorderShape(withTitle ? "capsule" : "circle"),
        labelStyle(withTitle ? "titleAndIcon" : "iconOnly"),
        tint("red"),
      ]}
    >
      <HStack alignment="center" spacing={6}>
        <Image systemName="stop.fill" size={17} color="white" />
        {withTitle ? (
          <Text modifiers={[font({ textStyle: "body", weight: "semibold" }), foregroundStyle("white")]}>
            {props.stopLabel}
          </Text>
        ) : null}
      </HStack>
    </Button>
  );

  const banner = (
    <HStack alignment="center" spacing={12} modifiers={[padding({ all: 16 })]}>
      <VStack alignment="leading" spacing={2}>
        {status()}
        {timer("largeTitle", false)}
      </VStack>
      <Spacer />
      <HStack alignment="center" spacing={10}>
        {toggleButton(false)}
        {stopButton(false)}
      </HStack>
    </HStack>
  );

  return {
    banner,
    bannerSmall: banner,
    expandedLeading: <HStack modifiers={[padding({ leading: 6, top: 4 })]}>{status()}</HStack>,
    expandedTrailing: <HStack modifiers={[padding({ trailing: 6 })]}>{timer("title2", false)}</HStack>,
    expandedBottom: (
      <HStack alignment="center" spacing={10} modifiers={[padding({ top: 8 })]}>
        {toggleButton(true)}
        <Spacer />
        {stopButton(true)}
      </HStack>
    ),
    compactLeading: glyph(14),
    compactTrailing: (
      <HStack modifiers={[frame({ maxWidth: 52, alignment: "trailing" })]}>{timer("caption", true)}</HStack>
    ),
    minimal: glyph(12),
  };
};

export default createLiveActivity<RecordingActivityProps>("BasaltRecording", RecordingActivity);
