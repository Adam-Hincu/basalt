import {
  formatElapsed,
  stopRecording,
  toggleRecordingPaused,
  useActiveRecorder,
  useRecordingSession,
  type RecordingSource,
} from "@/api/record";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import {
  color,
  fontStyle,
  glassSurface,
  recordControl,
  space,
  waveform,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  Image,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  contentShape,
  contentTransition,
  monospacedDigit,
  buttonStyle,
  frame,
  ignoreSafeArea,
  interactiveDismissDisabled,
  presentationDetents,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactElement } from "react";

import { Waveform } from "../../../modules/waveform";
import { useElapsed } from "./use-elapsed";

type RecordSheetProps = {
  /** It shows while a recording started from here is on. */
  source: RecordingSource;
  /** The button the sheet grows out of. Without one it slides up. */
  anchor?: ReactElement;
  /** Scope shared with the button's `zoomTransitionSource`. */
  zoomScope?: string;
};

/** On the icon, not on the button: only the button's own content takes taps. */
const recordGlass = [
  frame({ width: recordControl.size, height: recordControl.size }),
  contentShape(shapes.circle()),
  glassSurface("circle", { fallback: color.tertiaryFill }),
];

/**
 * Medium, non-dismissible sheet for as long as a recording is on. With an
 * `anchor` it grows out of it, and shrinks back into it; that needs a
 * `ZoomTransitionScope` around it. Render it inside a `Host`.
 */
export function RecordSheet({ source, anchor, zoomScope }: RecordSheetProps) {
  const { t } = useTranslation();
  const session = useRecordingSession();
  const isPresented = session.source === source;
  const paused = isPresented && session.paused;
  const active = useActiveRecorder();
  const recorder = isPresented ? active : null;
  const elapsed = useElapsed(recorder, paused, isPresented);

  return (
    <BottomSheet
      anchor={anchor}
      zoomScope={zoomScope}
      isPresented={isPresented}
      onIsPresentedChange={(next) => {
        if (!next && isPresented) stopRecording();
      }}
    >
      <VStack
        alignment="center"
        spacing={0}
        modifiers={[
          frame({ maxWidth: Infinity, maxHeight: Infinity }),
          // Measure the bottom gap from the sheet's edge, like the top one.
          ignoreSafeArea({ edges: "bottom" }),
          // Centered in the sheet: a vertical bar beside it takes nothing here.
          ignoreSafeArea({ edges: "horizontal" }),
          presentationDetents(["medium", "large"], { selection: "medium" }),
          interactiveDismissDisabled(),
        ]}
      >
        <Spacer minLength={waveform.minGap} />
        <Text
          modifiers={[
            fontStyle("largeTitle", { weight: "light" }),
            monospacedDigit(),
            contentTransition("numericText"),
            animation(Animation.default, elapsed),
          ]}
        >
          {formatElapsed(elapsed)}
        </Text>
        <Spacer minLength={waveform.minGap} />
        <Waveform
          recorder={recorder}
          paused={paused}
          bar={waveform.bar}
          gap={waveform.gap}
          height={waveform.height}
          tint={waveform.tint}
          track={waveform.track}
        />
        <Spacer minLength={waveform.minGap} />
        <HStack spacing={space.xxl} alignment="center">
          <Button
            onPress={() => void toggleRecordingPaused()}
            modifiers={[
              buttonStyle("plain"),
              accessibilityLabel(
                paused ? t("compose.play") : t("compose.pause"),
              ),
            ]}
          >
            <Image
              systemName={paused ? "play.fill" : "pause.fill"}
              size={recordControl.icon}
              modifiers={recordGlass}
            />
          </Button>
          <Button
            onPress={stopRecording}
            modifiers={[
              buttonStyle("plain"),
              accessibilityLabel(t("compose.stop")),
            ]}
          >
            <Image
              systemName="stop.fill"
              size={recordControl.icon}
              modifiers={recordGlass}
            />
          </Button>
        </HStack>
        <Spacer minLength={waveform.minGap} />
      </VStack>
    </BottomSheet>
  );
}
