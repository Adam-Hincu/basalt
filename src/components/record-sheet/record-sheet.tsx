import {
  closeRecordSheet,
  continueToMicrophone,
  formatElapsed,
  openSavedRecording,
  recordSheetClosed,
  retryRecording,
  stopRecording,
  toggleRecordingPaused,
  useActiveRecorder,
  useRecordingSession,
  type RecordingSession,
  type RecordingSource,
} from "@/api/record";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Spinner } from "@/components/ui/spinner";
import {
  color,
  fg,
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
  disabled,
  frame,
  ignoreSafeArea,
  interactiveDismissDisabled,
  presentationDetents,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import type { AudioRecorder } from "expo-audio";
import type { ReactElement } from "react";
import { Linking } from "react-native";

import { Waveform } from "../../../modules/waveform";
import { RecordMessage } from "./record-message";
import { useElapsed } from "./use-elapsed";
import { useSlowStart } from "./use-slow-start";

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

/** The time, the waveform, and pause and stop. */
function RecordControls({
  session,
  recorder,
  presented,
}: {
  session: RecordingSession;
  recorder: AudioRecorder | null;
  presented: boolean;
}) {
  const { t } = useTranslation();
  const { paused, interrupted } = session;
  const starting = useSlowStart(presented && session.phase === "starting");
  const counted = useElapsed(recorder, paused, presented);
  // Without a recorder it only shows a state, for the development tools.
  const elapsed = counted || session.seconds;

  return (
    <VStack
      alignment="center"
      spacing={0}
      modifiers={[frame({ maxWidth: Infinity, maxHeight: Infinity })]}
    >
      <Spacer minLength={waveform.minGap} />
      <VStack spacing={space.xs}>
        <Text
          modifiers={[
            fontStyle("largeTitle", { weight: "light" }),
            starting ? fg.tertiary : fg.primary,
            monospacedDigit(),
            contentTransition("numericText"),
            animation(Animation.default, elapsed),
          ]}
        >
          {formatElapsed(elapsed)}
        </Text>
        {interrupted ? (
          <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>
            {t("record.interrupted")}
          </Text>
        ) : null}
      </VStack>
      <Spacer minLength={waveform.minGap} />
      {starting ? (
        <Spinner
          label={t("record.starting")}
          modifiers={[frame({ height: waveform.height })]}
        />
      ) : (
        <Waveform
          recorder={recorder}
          paused={paused}
          bar={waveform.bar}
          gap={waveform.gap}
          height={waveform.height}
          tint={waveform.tint}
          track={waveform.track}
        />
      )}
      <Spacer minLength={waveform.minGap} />
      <HStack spacing={space.xxl} alignment="center">
        <Button
          onPress={() => void toggleRecordingPaused()}
          modifiers={[
            buttonStyle("plain"),
            disabled(starting),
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
  );
}

function RecordSheetContent({
  session,
  recorder,
  presented,
}: {
  session: RecordingSession;
  recorder: AudioRecorder | null;
  presented: boolean;
}) {
  const { t } = useTranslation();
  const cancel = { label: t("actions.cancel"), onPress: closeRecordSheet };

  switch (session.phase) {
    case "intro":
    case "asking":
      return (
        <RecordMessage
          tinted
          icon="mic"
          title={t("record.intro.title")}
          description={t("record.intro.description")}
          action={{
            label: t("actions.continue"),
            onPress: () => void continueToMicrophone(),
          }}
        />
      );
    case "denied":
      return (
        <RecordMessage
          icon="mic.slash"
          title={t("record.denied.title")}
          description={t("record.denied.description")}
          action={{
            label: t("actions.openSettings"),
            onPress: () => {
              closeRecordSheet();
              void Linking.openSettings();
            },
          }}
          dismiss={cancel}
        />
      );
    case "failed":
      return (
        <RecordMessage
          icon="mic.slash"
          title={t("record.failed.title")}
          description={t("record.failed.description")}
          action={{ label: t("actions.tryAgain"), onPress: retryRecording }}
          dismiss={cancel}
        />
      );
    case "broken":
      return (
        <RecordMessage
          icon="exclamationmark.triangle"
          title={t("record.broken.title")}
          description={t("record.broken.description", {
            time: formatElapsed(Math.floor(session.seconds)),
          })}
          action={{
            label: t("record.broken.open"),
            onPress: openSavedRecording,
          }}
          dismiss={{ label: t("actions.close"), onPress: closeRecordSheet }}
        />
      );
    default:
      return (
        <RecordControls
          session={session}
          recorder={recorder}
          presented={presented}
        />
      );
  }
}

/**
 * Medium, non-dismissible sheet for a recording, and for what is in its way. With
 * an `anchor` it grows out of it, and shrinks back into it; that needs a
 * `ZoomTransitionScope` around it. Render it inside a `Host`.
 */
export function RecordSheet({ source, anchor, zoomScope }: RecordSheetProps) {
  const session = useRecordingSession();
  const isPresented = session.source === source;
  const active = useActiveRecorder();

  return (
    <BottomSheet
      anchor={anchor}
      zoomScope={zoomScope}
      isPresented={isPresented}
      onIsPresentedChange={(next) => {
        if (!next && isPresented) closeRecordSheet();
      }}
      onDismiss={recordSheetClosed}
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
        {/* The session keeps its phase as it closes, so this does not change. */}
        <RecordSheetContent
          session={session}
          recorder={isPresented ? active : null}
          presented={isPresented}
        />
      </VStack>
    </BottomSheet>
  );
}
