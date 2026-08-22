import {
  Button,
  Circle,
  HStack,
  RoundedRectangle,
  Spacer,
  Text,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  activityBackgroundTint,
  buttonStyle,
  contentShape,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  layoutPriority,
  lineLimit,
  minimumScaleFactor,
  monospacedDigit,
  multilineTextAlignment,
  padding,
  shapes,
  truncationMode,
} from "@expo/ui/swift-ui/modifiers";
import {
  createLiveActivity,
  type LiveActivityEnvironment,
} from "expo-widgets";

export type RecordingLiveActivityProps = {
  startedAt: number;
  title: string;
  stopLabel: string;
};

/**
 * Isolated ActivityKit layout. Colors, sizes, and helpers stay inside this
 * function so the widget JS runtime cannot hit missing module bindings.
 */
function RecordingLiveActivityLayout(
  props: RecordingLiveActivityProps,
  _environment: LiveActivityEnvironment,
) {
  "widget";

  const recordingRed = "#FF453A";
  const islandBlack = "#000000";
  const islandWhite = "#FFFFFF";
  const compactDot = 10;
  const groupHeight = 52;
  const stopSize = 52;
  const stopRing = 4;
  const stopGlyph = 18;
  const stopGlyphRadius = 6;
  const groupSpacing = 8;
  const controlsSpacing = 16;
  const lockPadding = 14;
  // Extra outer inset so compact side margins read closer to top/bottom.
  const compactInset = 6;
  // Hard widths hug digit runs so the compact island doesn't keep a dead gap.
  const compactTimerWidth = 34;
  const expandedTimerWidth = 56;
  const activityLimitMs = 8 * 60 * 60 * 1000;
  const startedAt = new Date(props.startedAt);
  const endsAt = new Date(props.startedAt + activityLimitMs);

  const recordingDot = (
    <Circle
      modifiers={[
        frame({ width: compactDot, height: compactDot }),
        foregroundStyle(recordingRed),
      ]}
    />
  );

  const compactLeading = (
    <HStack modifiers={[padding({ leading: compactInset }), fixedSize()]}>
      {recordingDot}
    </HStack>
  );

  function compactTimer(tint: string) {
    return (
      <Text
        timerInterval={{ lower: startedAt, upper: endsAt }}
        countsDown={false}
        modifiers={[
          font({ weight: "semibold", size: 13 }),
          foregroundStyle(tint),
          monospacedDigit(),
          lineLimit(1),
          minimumScaleFactor(0.5),
          truncationMode("head"),
          multilineTextAlignment("trailing"),
          frame({ width: compactTimerWidth, alignment: "trailing" }),
        ]}
      />
    );
  }

  const compactTrailing = (
    <HStack modifiers={[padding({ trailing: compactInset }), fixedSize()]}>
      {compactTimer(islandWhite)}
    </HStack>
  );

  function expandedTimer(tint: string) {
    return (
      <Text
        timerInterval={{ lower: startedAt, upper: endsAt }}
        countsDown={false}
        modifiers={[
          font({ weight: "semibold", textStyle: "subheadline" }),
          foregroundStyle(tint),
          monospacedDigit(),
          lineLimit(1),
          minimumScaleFactor(0.5),
          truncationMode("head"),
          multilineTextAlignment("trailing"),
          frame({ width: expandedTimerWidth, alignment: "trailing" }),
        ]}
      />
    );
  }

  const stopButton = (
    <Button
      target="basalt-recording.stop"
      modifiers={[
        buttonStyle("plain"),
        frame({ width: stopSize, height: stopSize }),
        contentShape(shapes.circle()),
        accessibilityLabel(props.stopLabel),
      ]}
    >
      <ZStack>
        <Circle
          modifiers={[
            frame({ width: stopSize, height: stopSize }),
            foregroundStyle(islandWhite),
          ]}
        />
        <Circle
          modifiers={[
            frame({
              width: stopSize - stopRing * 2,
              height: stopSize - stopRing * 2,
            }),
            foregroundStyle(islandBlack),
          ]}
        />
        <RoundedRectangle
          cornerRadius={stopGlyphRadius}
          modifiers={[
            frame({ width: stopGlyph, height: stopGlyph }),
            foregroundStyle(recordingRed),
          ]}
        />
      </ZStack>
    </Button>
  );

  const leftGroup = (
    <HStack
      alignment="center"
      spacing={groupSpacing}
      modifiers={[
        frame({
          minWidth: 0,
          maxWidth: Infinity,
          height: groupHeight,
          alignment: "center",
        }),
      ]}
    >
      {recordingDot}
      <Text
        modifiers={[
          font({ weight: "semibold", textStyle: "subheadline" }),
          foregroundStyle(islandWhite),
          lineLimit(1),
          minimumScaleFactor(0.7),
          truncationMode("tail"),
          frame({ minWidth: 0, maxWidth: Infinity, alignment: "leading" }),
        ]}
      >
        {props.title}
      </Text>
    </HStack>
  );

  const islandLeading = (
    <HStack
      alignment="center"
      spacing={groupSpacing}
      modifiers={[
        frame({ maxHeight: Infinity, alignment: "center" }),
        fixedSize({ horizontal: true, vertical: false }),
      ]}
    >
      {recordingDot}
      <Text
        modifiers={[
          font({ weight: "semibold", textStyle: "subheadline" }),
          foregroundStyle(islandWhite),
          lineLimit(1),
          layoutPriority(1),
          fixedSize({ horizontal: true, vertical: false }),
        ]}
      >
        {props.title}
      </Text>
    </HStack>
  );

  const rightGroup = (
    <HStack
      alignment="center"
      spacing={controlsSpacing}
      modifiers={[frame({ height: groupHeight, alignment: "trailing" })]}
    >
      {expandedTimer(recordingRed)}
      {stopButton}
    </HStack>
  );

  return {
    banner: (
      <HStack
        alignment="center"
        modifiers={[
          padding({ all: lockPadding }),
          activityBackgroundTint(islandBlack),
          frame({ maxWidth: Infinity }),
        ]}
      >
        {leftGroup}
        <Spacer />
        {rightGroup}
      </HStack>
    ),
    compactLeading,
    compactTrailing,
    minimal: recordingDot,
    expandedLeading: islandLeading,
    expandedTrailing: (
      <HStack
        alignment="center"
        modifiers={[
          frame({
            maxWidth: Infinity,
            maxHeight: Infinity,
            alignment: "trailing",
          }),
        ]}
      >
        <Spacer />
        {rightGroup}
      </HStack>
    ),
  };
}

export default createLiveActivity(
  "BasaltRecording",
  RecordingLiveActivityLayout,
);
