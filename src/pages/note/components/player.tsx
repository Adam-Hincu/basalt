import { useRecordingPlayback } from "@/api/audio";
import {
  buttonBorder,
  insetGroupedSurface,
  pad,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  VStack,
} from "@expo/ui/swift-ui";
import {
  buttonStyle,
  controlSize,
  frame,
  labelStyle,
  scaleEffect,
} from "@expo/ui/swift-ui/modifiers";
import { ProgressBar } from "./progress-bar";

const SKIP_SEC = 10;
/** Relative to `extraLarge` glass circle — play slightly up, skips a bit down. */
const PLAY_SCALE = 1.08;
const SKIP_SCALE = 0.86;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export type NotePlayerProps = {
  uri: string;
  onScrubbingChange?: (scrubbing: boolean) => void;
};

export function NotePlayer({ uri, onScrubbingChange }: NotePlayerProps) {
  const { t } = useTranslation();
  const { status, play, pause, seek } = useRecordingPlayback(uri);
  const durationSec = status.duration;
  const positionSec = status.currentTime;
  const progress = durationSec > 0 ? clamp01(positionSec / durationSec) : 0;
  const circularButtonModifiers = [
    buttonStyle("glass"),
    buttonBorder.circle,
    controlSize("extraLarge"),
    labelStyle("iconOnly"),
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
            modifiers={[
              ...circularButtonModifiers,
              scaleEffect(SKIP_SCALE),
            ]}
            onPress={() => {
              seek(Math.max(0, positionSec - SKIP_SEC));
            }}
          />
          <Button
            label={status.playing ? t("note.pause") : t("note.play")}
            systemImage={status.playing ? "pause.fill" : "play.fill"}
            modifiers={[
              ...circularButtonModifiers,
              scaleEffect(PLAY_SCALE),
            ]}
            onPress={() => {
              if (status.playing) {
                pause();
                return;
              }
              play();
            }}
          />
          <Button
            label={t("note.skipForward")}
            systemImage="goforward.10"
            modifiers={[
              ...circularButtonModifiers,
              scaleEffect(SKIP_SCALE),
            ]}
            onPress={() => {
              seek(Math.min(durationSec, positionSec + SKIP_SEC));
            }}
          />
        </HStack>
      </VStack>
    </VStack>
  );
}
