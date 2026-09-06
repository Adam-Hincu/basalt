import {
  flexLeading,
  insetGroupedSurface,
  pad,
  playbackControl,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ProgressBar } from "@/pages/note/components/progress-bar";
import { Button, HStack, Image, Spacer, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  frame,
  glassEffect,
  labelStyle,
} from "@expo/ui/swift-ui/modifiers";
import {
  useAudioPlayer,
  useAudioPlayerStatus,
  type AudioPlayerOptions,
  type AudioSource,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";

const SKIP_SECONDS = 10;

const glassControl = [
  buttonStyle("plain"),
  labelStyle("iconOnly"),
  frame({
    width: playbackControl.size,
    height: playbackControl.size,
  }),
  glassEffect({
    glass: { variant: "regular", interactive: true },
    shape: "circle",
  }),
] as const;

export type NoteAudioPlayerProps = {
  source: AudioSource;
  options?: AudioPlayerOptions;
};

export function NoteAudioPlayer({
  source,
  options,
}: NoteAudioPlayerProps) {
  const { t } = useTranslation();
  const player = useAudioPlayer(source, { updateInterval: 100, ...options });
  const status = useAudioPlayerStatus(player);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [scrubProgress, setScrubProgress] = useState(0);
  const interactingRef = useRef(false);

  const durationSec = status.duration ?? 0;
  const holdingScrub = isScrubbing || isSeeking;
  const progress = holdingScrub
    ? scrubProgress
    : durationSec > 0
      ? status.currentTime / durationSec
      : 0;
  const positionSec = holdingScrub
    ? scrubProgress * durationSec
    : status.currentTime;

  const togglePlayback = useCallback(async () => {
    if (status.playing) {
      player.pause();
      return;
    }

    const atEnd =
      status.didJustFinish ||
      (durationSec > 0 && status.currentTime >= durationSec - 0.1);

    if (atEnd) {
      await player.seekTo(0);
    }

    player.play();
  }, [
    durationSec,
    player,
    status.currentTime,
    status.didJustFinish,
    status.playing,
  ]);

  const skipBy = useCallback(
    (delta: number) => {
      const next = Math.min(
        Math.max(status.currentTime + delta, 0),
        status.duration || status.currentTime + delta,
      );
      void player.seekTo(next);
    },
    [player, status.currentTime, status.duration],
  );

  const handleProgressChange = useCallback(
    (next: number) => {
      setScrubProgress(next);

      if (!interactingRef.current && durationSec > 0) {
        setIsSeeking(true);
        void player.seekTo(next * durationSec);
      }
    },
    [durationSec, player],
  );

  const handleInteractionChange = useCallback((active: boolean) => {
    interactingRef.current = active;
    if (active) {
      setIsSeeking(false);
      setIsScrubbing(true);
      return;
    }

    setIsScrubbing(false);
    setIsSeeking(true);
  }, []);

  useEffect(() => {
    if (!isSeeking || isScrubbing) return;

    const timeout = setTimeout(() => setIsSeeking(false), 800);
    return () => clearTimeout(timeout);
  }, [isSeeking, isScrubbing]);

  useEffect(() => {
    if (!isSeeking || isScrubbing || durationSec <= 0) return;
    if (Math.abs(status.currentTime - scrubProgress * durationSec) < 0.12) {
      setIsSeeking(false);
    }
  }, [
    durationSec,
    isScrubbing,
    isSeeking,
    scrubProgress,
    status.currentTime,
  ]);

  return (
    <VStack
      alignment="leading"
      modifiers={[
        flexLeading,
        frame({ minWidth: 0, maxWidth: Infinity }),
        ...insetGroupedSurface(),
      ]}
    >
      <VStack
        spacing={space.lg}
        alignment="leading"
        modifiers={[
          flexLeading,
          pad.all("lg"),
          frame({ minWidth: 0, maxWidth: Infinity }),
        ]}
      >
        <ProgressBar
          progress={progress}
          positionSec={positionSec}
          durationSec={durationSec}
          label={t("note.audioPlayer.progressBar")}
          onProgressChange={handleProgressChange}
          onInteractionChange={handleInteractionChange}
          disabled={!Number.isFinite(durationSec) || durationSec <= 0}
        />
        <HStack
          spacing={space.lg}
          alignment="center"
          modifiers={[frame({ minWidth: 0, maxWidth: Infinity })]}
        >
          <Spacer />
          <Button
            onPress={() => skipBy(-SKIP_SECONDS)}
            modifiers={[
              ...glassControl,
              accessibilityLabel(t("note.audioPlayer.skipBack")),
            ]}
          >
            <Image systemName="gobackward.10" size={playbackControl.icon} />
          </Button>
          <Button
            onPress={togglePlayback}
            modifiers={[
              ...glassControl,
              accessibilityLabel(
                status.playing ? t("compose.pause") : t("compose.play"),
              ),
            ]}
          >
            <Image
              systemName={status.playing ? "pause.fill" : "play.fill"}
              size={playbackControl.icon}
            />
          </Button>
          <Button
            onPress={() => skipBy(SKIP_SECONDS)}
            modifiers={[
              ...glassControl,
              accessibilityLabel(t("note.audioPlayer.skipForward")),
            ]}
          >
            <Image systemName="goforward.10" size={playbackControl.icon} />
          </Button>
          <Spacer />
        </HStack>
      </VStack>
    </VStack>
  );
}
