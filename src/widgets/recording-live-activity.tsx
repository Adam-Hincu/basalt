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
 * Isolated ActivityKit layout.
 *
 * Runtime constants/helpers intentionally stay inside this function because
 * the Live Activity runs in Expo's isolated widget JS runtime.
 */
function RecordingLiveActivityLayout(
  props: RecordingLiveActivityProps,
  _environment: LiveActivityEnvironment,
) {
  "widget";

  // ---------------------------------------------------------------------------
  // Colors
  // ---------------------------------------------------------------------------

  const recordingRed = "#FF453A";
  const islandBlack = "#000000";
  const islandWhite = "#FFFFFF";

  // ---------------------------------------------------------------------------
  // Sizing
  // ---------------------------------------------------------------------------

  const compactDot = 10;

  const groupHeight = 52;

  const stopSize = 52;
  const stopRing = 4;
  const stopGlyph = 18;
  const stopGlyphRadius = 6;

  // Keep the title fairly close to its recording indicator.
  const titleSpacing = 7;

  // 16 was unnecessarily expensive inside the Dynamic Island.
  const controlsSpacing = 10;

  const lockPadding = 14;
  const compactInset = 5;

  // Hug "00:00" at 13pt — wider frames leave a dead gap in the compact island.
  const compactTimerWidth = 34;

  // 64 comfortably handles H:MM:SS while keeping the trailing region compact.
  const expandedTimerWidth = 64;

  const activityLimitMs = 8 * 60 * 60 * 1000;

  const startedAt = new Date(props.startedAt);
  const endsAt = new Date(props.startedAt + activityLimitMs);

  // ---------------------------------------------------------------------------
  // Recording indicator
  // ---------------------------------------------------------------------------

  const recordingDot = (
    <Circle
      modifiers={[
        frame({
          width: compactDot,
          height: compactDot,
        }),
        foregroundStyle(recordingRed),
      ]}
    />
  );

  // ---------------------------------------------------------------------------
  // Compact Dynamic Island
  // ---------------------------------------------------------------------------

  const compactLeading = (
    <HStack
      alignment="center"
      modifiers={[
        padding({
          leading: compactInset,
        }),
        fixedSize(),
      ]}
    >
      {recordingDot}
    </HStack>
  );

  function compactTimer(tint: string) {
    return (
      <Text
        timerInterval={{
          lower: startedAt,
          upper: endsAt,
        }}
        countsDown={false}
        modifiers={[
          font({
            weight: "semibold",
            size: 13,
          }),
          foregroundStyle(tint),
          monospacedDigit(),
          lineLimit(1),

          // Only the timer is allowed to scale slightly if absolutely needed.
          minimumScaleFactor(0.82),

          multilineTextAlignment("trailing"),

          frame({
            width: compactTimerWidth,
            alignment: "trailing",
          }),
        ]}
      />
    );
  }

  const compactTrailing = (
    <HStack
      alignment="center"
      modifiers={[
        padding({
          trailing: compactInset,
        }),
        fixedSize(),
      ]}
    >
      {compactTimer(islandWhite)}
    </HStack>
  );

  // ---------------------------------------------------------------------------
  // Expanded / Lock Screen timer
  // ---------------------------------------------------------------------------

  function expandedTimer(tint: string) {
    return (
      <Text
        timerInterval={{
          lower: startedAt,
          upper: endsAt,
        }}
        countsDown={false}
        modifiers={[
          font({
            weight: "semibold",
            size: 15,
          }),
          foregroundStyle(tint),
          monospacedDigit(),
          lineLimit(1),

          // The title should not shrink. The timer has more freedom instead.
          minimumScaleFactor(0.85),

          multilineTextAlignment("trailing"),

          frame({
            width: expandedTimerWidth,
            alignment: "trailing",
          }),
        ]}
      />
    );
  }

  // ---------------------------------------------------------------------------
  // Stop button
  // ---------------------------------------------------------------------------

  const stopButton = (
    <Button
      target="basalt-recording.stop"
      modifiers={[
        buttonStyle("plain"),

        frame({
          width: stopSize,
          height: stopSize,
        }),

        contentShape(shapes.circle()),

        accessibilityLabel(props.stopLabel),
      ]}
    >
      <ZStack>
        {/* White outer ring */}
        <Circle
          modifiers={[
            frame({
              width: stopSize,
              height: stopSize,
            }),
            foregroundStyle(islandWhite),
          ]}
        />

        {/* Black interior */}
        <Circle
          modifiers={[
            frame({
              width: stopSize - stopRing * 2,
              height: stopSize - stopRing * 2,
            }),
            foregroundStyle(islandBlack),
          ]}
        />

        {/* Red stop glyph */}
        <RoundedRectangle
          cornerRadius={stopGlyphRadius}
          modifiers={[
            frame({
              width: stopGlyph,
              height: stopGlyph,
            }),
            foregroundStyle(recordingRed),
          ]}
        />
      </ZStack>
    </Button>
  );

  // ---------------------------------------------------------------------------
  // Title
  //
  // Important:
  //
  // Do NOT give this minimumScaleFactor or truncationMode.
  // We specifically want "Basalt Recording" to stay readable and complete.
  //
  // fixedSize(horizontal: true) tells SwiftUI to preserve the intrinsic width
  // of this short title rather than immediately compressing it.
  // ---------------------------------------------------------------------------

  const titleText = (
    <Text
      modifiers={[
        font({
          weight: "semibold",
          size: 14,
        }),

        foregroundStyle(islandWhite),

        lineLimit(1),

        // Protect the title when competing with trailing controls.
        layoutPriority(2),

        // Do not collapse "Basalt Recording" into a tiny/ellipsized label.
        fixedSize({
          horizontal: true,
          vertical: false,
        }),
      ]}
    >
      {props.title}
    </Text>
  );

  // ---------------------------------------------------------------------------
  // Shared left side
  // ---------------------------------------------------------------------------

  const leadingGroup = (
    <HStack
      alignment="center"
      spacing={titleSpacing}
      modifiers={[
        frame({
          height: groupHeight,
          alignment: "center",
        }),

        // Treat dot + title as one intrinsic unit.
        fixedSize({
          horizontal: true,
          vertical: false,
        }),
      ]}
    >
      {recordingDot}
      {titleText}
    </HStack>
  );

  // ---------------------------------------------------------------------------
  // Shared right side
  // ---------------------------------------------------------------------------

  const rightGroup = (
    <HStack
      alignment="center"
      spacing={controlsSpacing}
      modifiers={[
        frame({
          height: groupHeight,
          alignment: "trailing",
        }),
        fixedSize({
          horizontal: true,
          vertical: false,
        }),
      ]}
    >
      {/*
       * White rather than red.
       *
       * Red belongs to the recording indicator and stop glyph.
       */}
      {expandedTimer(islandWhite)}

      {stopButton}
    </HStack>
  );

  // ---------------------------------------------------------------------------
  // ActivityKit presentations
  // ---------------------------------------------------------------------------

  return {
    /**
     * Lock Screen Live Activity.
     *
     * Same left/right content as the expanded Dynamic Island.
     */
    banner: (
      <HStack
        alignment="center"
        modifiers={[
          frame({
            minHeight: 80,
            maxWidth: Infinity,
            alignment: "center",
          }),

          padding({
            horizontal: lockPadding,
          }),

          activityBackgroundTint(islandBlack),
        ]}
      >
        {leadingGroup}

        <Spacer />

        {rightGroup}
      </HStack>
    ),

    /**
     * Compact Dynamic Island.
     */
    compactLeading,

    compactTrailing,

    /**
     * Minimal Dynamic Island presentation.
     */
    minimal: recordingDot,

    /**
     * Expanded Dynamic Island — leading side.
     *
     * Let ActivityKit own the actual placement around the camera hardware.
     * We only vertically center our own content.
     */
    expandedLeading: (
      <HStack
        alignment="center"
        modifiers={[
          frame({
            maxHeight: Infinity,
            alignment: "center",
          }),
        ]}
      >
        {leadingGroup}
      </HStack>
    ),

    /**
     * Expanded Dynamic Island — trailing side.
     */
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