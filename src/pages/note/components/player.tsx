import {
  buttonBorder,
  fg,
  fontStyle,
  insetGroupedSurface,
  pad,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  HStack,
  Spacer,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  controlSize,
  frame,
  labelStyle,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useState } from "react";
import { ProgressBar } from "./progress-bar";

/** Placeholder duration — no audio wired yet. */
const DURATION_SEC = 3 * 60 + 24;
const TICK_MS = 100;

function clamp01(value: number) {
  return Math.min(1, Math.max(0, value));
}

function formatClock(seconds: number) {
  const total = Math.max(0, Math.min(DURATION_SEC, Math.floor(seconds)));
  const minutes = Math.floor(total / 60);
  const remainder = total % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}

export function NotePlayer() {
  const { t } = useTranslation();
  const [playing, setPlaying] = useState(false);
  const [scrubbing, setScrubbing] = useState(false);
  const [positionSec, setPositionSec] = useState(0);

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
  const elapsedSec = Math.floor(positionSec);
  const elapsedLabel = formatClock(positionSec);
  const durationLabel = formatClock(DURATION_SEC);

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
          label={t("note.scrubber")}
          onProgressChange={(next) => {
            setPositionSec(next * DURATION_SEC);
          }}
          onInteractionChange={(active) => {
            setScrubbing(active);
            if (active) {
              setPlaying(false);
            }
          }}
        />
        <HStack
          alignment="center"
          modifiers={[frame({ maxWidth: Infinity })]}
        >
          <Text
            modifiers={[
              fontStyle("caption2", { design: "monospaced" }),
              fg.secondary,
              contentTransition("numericText"),
              animation(Animation.default, elapsedSec),
            ]}
          >
            {elapsedLabel}
          </Text>
          <Spacer />
          <Text
            modifiers={[
              fontStyle("caption2", { design: "monospaced" }),
              fg.secondary,
            ]}
          >
            {durationLabel}
          </Text>
        </HStack>
        <Button
          label={playing ? t("note.pause") : t("note.play")}
          systemImage={playing ? "pause.fill" : "play.fill"}
          modifiers={[
            buttonStyle("glass"),
            buttonBorder.circle,
            controlSize("extraLarge"),
            labelStyle("iconOnly"),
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
      </VStack>
    </VStack>
  );
}
