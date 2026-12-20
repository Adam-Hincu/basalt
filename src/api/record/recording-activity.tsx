import {
    Button,
    Circle,
    HStack,
    Image,
    Spacer,
    Text,
    VStack,
    ZStack,
} from "@expo/ui/swift-ui";
import {
    aspectRatio,
    buttonStyle,
    font,
    foregroundStyle,
    frame,
    labelStyle,
    lineLimit,
    monospacedDigit,
    padding,
    resizable,
    truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import { createLiveActivity, type LiveActivityEnvironment } from "expo-widgets";

export type RecordingActivityProps = {
  iconUri: string;
  compactIconUri: string;
  title: string;
  /** "Recording" or "Paused". */
  subtitle: string;
  /** Epoch ms the timer counts from (now minus time already recorded). */
  timerStart: number;
  /** Epoch ms the timer is frozen at, or 0 while recording. */
  pausedAt: number;
};

/** Must match `RECORDING_*_TARGET` in `recording-live.ts`. */
const RecordingActivity = (props: RecordingActivityProps, _environment: LiveActivityEnvironment) => {
  "widget";

  const paused = props.pausedAt > 0;
  const lower = new Date(props.timerStart);
  const upper = new Date(props.timerStart + 24 * 60 * 60 * 1000);
  const pauseTime = paused ? new Date(props.pausedAt) : undefined;
  const controlSize = frame({ width: 44, height: 44 });
  const compactSize = frame({ width: 24, height: 24 });
  const iconStyle = [resizable(), aspectRatio({ ratio: 1, contentMode: "fit" }), frame({ width: 44, height: 44 })];
  const compactIconStyle = [resizable(), aspectRatio({ ratio: 1, contentMode: "fit" }), compactSize];
  const fillHeight = frame({ maxHeight: Infinity, alignment: "center" });
  const accent = paused ? "orange" : "red";
  // Without the shared container (e.g. an unsigned build) there are no icon files: use a symbol.
  const appIcon = () =>
    props.iconUri ? (
      <Image uiImage={props.iconUri} modifiers={iconStyle} />
    ) : (
      <Image systemName="waveform" size={26} color={accent} />
    );
  const compactIcon = () =>
    props.compactIconUri ? (
      <Image uiImage={props.compactIconUri} modifiers={compactIconStyle} />
    ) : (
      <Image systemName="waveform" size={14} color={accent} />
    );

  const timer = (style: "title" | "headline" | "caption") => (
    <Text
      timerInterval={{ lower, upper }}
      countsDown={false}
      pauseTime={pauseTime}
      modifiers={[
        font({ textStyle: style, weight: "semibold" }),
        monospacedDigit(),
        foregroundStyle(paused ? { type: "hierarchical", style: "secondary" } : "primary"),
        lineLimit(1),
      ]}
    />
  );

  const status = () => (
    <HStack alignment="center" spacing={6}>
      <Circle modifiers={[frame({ width: 8, height: 8 }), foregroundStyle(accent)]} />
      <Text
        modifiers={[
          font({ textStyle: "subheadline" }),
          foregroundStyle({ type: "hierarchical", style: "secondary" }),
          lineLimit(1),
          truncationMode("tail"),
        ]}
      >
        {props.subtitle}
      </Text>
    </HStack>
  );

  const control = (target: string, symbol: "play.fill" | "pause.fill" | "stop.fill") => (
    <Button
      target={target}
      onPress={() => props}
      modifiers={[labelStyle("iconOnly"), buttonStyle("plain"), controlSize]}
    >
      <ZStack alignment="center" modifiers={[controlSize]}>
        <Circle modifiers={[controlSize, foregroundStyle({ type: "hierarchical", style: "quaternary" })]} />
        <Image systemName={symbol} size={18} color={target === "recording-stop" ? "red" : "white"} />
      </ZStack>
    </Button>
  );

  const controls = () => (
    <HStack alignment="center" spacing={10}>
      {control("recording-toggle", paused ? "play.fill" : "pause.fill")}
      {control("recording-stop", "stop.fill")}
    </HStack>
  );

  const banner = (
    <HStack alignment="center" spacing={12} modifiers={[padding({ all: 14 })]}>
      {appIcon()}
      <VStack alignment="leading" spacing={2}>
        {timer("title")}
        {status()}
      </VStack>
      <Spacer />
      {controls()}
    </HStack>
  );

  return {
    banner,
    bannerSmall: banner,
    expandedLeading: (
      <ZStack alignment="center" modifiers={[fillHeight]}>
        {appIcon()}
      </ZStack>
    ),
    expandedCenter: (
      <VStack alignment="leading" spacing={2} modifiers={[padding({ leading: 12 })]}>
        {timer("title")}
        {status()}
      </VStack>
    ),
    expandedTrailing: (
      <ZStack alignment="center" modifiers={[fillHeight]}>
        {controls()}
      </ZStack>
    ),
    compactLeading: (
      <HStack alignment="center" spacing={4}>
        <Circle modifiers={[frame({ width: 8, height: 8 }), foregroundStyle(accent)]} />
        {compactIcon()}
      </HStack>
    ),
    compactTrailing: (
      <HStack alignment="center" modifiers={[frame({ maxWidth: 56 })]}>
        {timer("caption")}
      </HStack>
    ),
    minimal: <Circle modifiers={[frame({ width: 10, height: 10 }), foregroundStyle(accent)]} />,
  };
};

export default createLiveActivity<RecordingActivityProps>("BasaltRecording", RecordingActivity);
