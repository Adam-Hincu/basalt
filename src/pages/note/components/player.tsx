import { useRecordingPlayback } from "@/api/audio";
import { useErrorDialog } from "@/components/ui/error-dialog";
import {
  buttonBorder,
  color,
  fontStyle,
  insetGroupedSurface,
  pad,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  Image,
  ProgressView,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  contentShape,
  controlSize,
  disabled,
  frame,
  glassEffect,
  labelStyle,
  opacity,
  progressViewStyle,
  scaleEffect,
  shapes,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect } from "react";
import { ProgressBar } from "./progress-bar";

const SKIP_SEC = 10;
/** Relative to `extraLarge` glass circle — play slightly up, skips a bit down. */
const PLAY_SCALE = 1.08;
const SKIP_SCALE = 0.86;
const playControl = space.xxxl + space.lg;
const playGlyph = space.xxxl;
const glyphCrossfade = Animation.easeInOut({ duration: 0.22 });

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export type NotePlayerProps = {
  uri: string;
  durationMillis: number;
  onScrubbingChange?: (scrubbing: boolean) => void;
};

export function NotePlayer({
  uri,
  durationMillis,
  onScrubbingChange,
}: NotePlayerProps) {
  const { t } = useTranslation();
  const { present } = useErrorDialog();
  const { status, play, pause, seek, clearError } = useRecordingPlayback(uri);

  useEffect(() => {
    if (!status.error) {
      return;
    }

    present({
      title: "note.playFailedTitle",
      message: "note.playFailed",
    });
    clearError();
  }, [clearError, present, status.error]);

  const previewDurationSec = Math.max(0, durationMillis / 1000);
  const durationSec =
    status.isLoaded && status.duration > 0 ? status.duration : previewDurationSec;
  const positionSec = status.isLoaded ? status.currentTime : 0;
  const progress = durationSec > 0 ? clamp01(positionSec / durationSec) : 0;
  const skipModifiers = [
    buttonStyle("glass"),
    buttonBorder.circle,
    controlSize("extraLarge"),
    labelStyle("iconOnly"),
    scaleEffect(SKIP_SCALE),
    disabled(status.isBusy),
  ];

  return (
    <VStack
      modifiers={[
        ...insetGroupedSurface(),
        frame({ maxWidth: Infinity }),
      ]}
    >
      <VStack
        alignment="center"
        spacing={space.sm}
        modifiers={[pad.all("lg"), frame({ maxWidth: Infinity })]}
      >
        <ProgressBar
          progress={progress}
          positionSec={positionSec}
          durationSec={durationSec}
          label={t("note.scrubber")}
          onProgressChange={(next) => {
            seek(next * durationSec);
          }}
          onInteractionChange={(active) => {
            onScrubbingChange?.(active);
          }}
        />
        <HStack
          alignment="center"
          spacing={space.xl}
          modifiers={[frame({ maxWidth: Infinity })]}
        >
          <Button
            label={t("note.skipBack")}
            systemImage="gobackward.10"
            modifiers={skipModifiers}
            onPress={() => {
              seek(Math.max(0, positionSec - SKIP_SEC));
            }}
          />
          <Button
            onPress={() => {
              if (status.isBusy) {
                return;
              }
              if (status.playing) {
                pause();
                return;
              }
              play();
            }}
            modifiers={[
              buttonStyle("plain"),
              buttonBorder.circle,
              frame({ width: playControl, height: playControl }),
              contentShape(shapes.circle()),
              scaleEffect(PLAY_SCALE),
              disabled(status.isBusy),
              accessibilityLabel(
                status.isBusy
                  ? t("note.loading")
                  : status.playing
                    ? t("note.pause")
                    : t("note.play"),
              ),
            ]}
          >
            <ZStack
              modifiers={[
                frame({ width: playControl, height: playControl }),
                glassEffect({
                  glass: {
                    variant: "regular",
                    interactive: !status.isBusy,
                  },
                  shape: "circle",
                }),
              ]}
            >
              <Image
                systemName={status.playing ? "pause.fill" : "play.fill"}
                color={color.label}
                modifiers={[
                  fontStyle("title2"),
                  opacity(status.isBusy ? 0 : 1),
                  animation(glyphCrossfade, status.isBusy),
                ]}
              />
              <ProgressView
                modifiers={[
                  progressViewStyle("circular"),
                  frame({ width: playGlyph, height: playGlyph }),
                  opacity(status.isBusy ? 1 : 0),
                  animation(glyphCrossfade, status.isBusy),
                ]}
              />
            </ZStack>
          </Button>
          <Button
            label={t("note.skipForward")}
            systemImage="goforward.10"
            modifiers={skipModifiers}
            onPress={() => {
              seek(Math.min(durationSec, positionSec + SKIP_SEC));
            }}
          />
        </HStack>
      </VStack>
    </VStack>
  );
}
