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
import { useEffect, useState } from "react";
import { ProgressBar } from "./progress-bar";

/** Placeholder duration — no audio wired yet. */
const DURATION_SEC = 3 * 60 + 24;
const SKIP_SEC = 10;
const TICK_MS = 100;
/** Relative to `extraLarge` glass circle — play slightly up, skips a bit down. */
const PLAY_SCALE = 1.08;
const SKIP_SCALE = 0.86;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

export type NotePlayerProps = {
  onScrubbingChange?: (scrubbing: boolean) => void;
};

export function NotePlayer({ onScrubbingChange }: NotePlayerProps) {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [positionSec, setPositionSec] = useState(0);
  const circularButtonModifiers = [
    buttonStyle("glass"),
    buttonBorder.circle,
    controlSize("extraLarge"),
    labelStyle("iconOnly"),
  ];

  useEffect(() => {
    if (!playing || scrubbing) {
      return;
    }

    const id = setInterval(() => {
      setPositionSec((current) => {
        if (current >= DURATION_SEC) {
          return DURATION_SEC;
        }
        return Math.min(DURATION_SEC, current + TICK_MS / 1000);
      });
    }, TICK_MS);

    return () => clearInterval(id);
  }, [playing, scrubbing]);

  useEffect(() => {
    if (playing && positionSec >= DURATION_SEC) {
      setPlaying(false);
    }
  }, [playing, positionSec]);

  const progress = clamp01(positionSec / DURATION_SEC);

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
          durationSec={DURATION_SEC}
          label={t("note.scrubber")}
          onProgressChange={(next) => {
            setPositionSec(next * DURATION_SEC);
          }}
          onInteractionChange={(active) => {
            setScrubbing(active);
            onScrubbingChange?.(active);
            if (active) {
              setPlaying(false);
            }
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
              setPositionSec((current) => Math.max(0, current - SKIP_SEC));
            }}
          />
          <Button
            label={playing ? t("note.pause") : t("note.play")}
            systemImage={playing ? "pause.fill" : "play.fill"}
            modifiers={[
              ...circularButtonModifiers,
              scaleEffect(PLAY_SCALE),
            ]}
            onPress={() => {
              if (playing) {
                setPlaying(false);
                return;
              }
              if (positionSec >= DURATION_SEC) {
                setPositionSec(0);
              }
              setPlaying(true);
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
              setPositionSec((current) =>
                Math.min(DURATION_SEC, current + SKIP_SEC),
              );
            }}
          />
        </HStack>
      </VStack>
    </VStack>
  );
}
