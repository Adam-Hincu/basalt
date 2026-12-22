import {
  color,
  flexLeading,
  insetGroupedSurface,
  pad,
  playbackControl,
  space,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { ProgressBar } from "@/pages/note/components/progress-bar";
import { Button, HStack, Image, ProgressView, Spacer, VStack } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  buttonStyle,
  frame,
  glassEffect,
  labelStyle,
  progressViewStyle,
  tint,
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
  durationMs: number;
  options?: AudioPlayerOptions;
};

export function NoteAudioPlayer({
  source,
  durationMs,
  options,
}: NoteAudioPlayerProps) {
  const { t } = useTranslation();
  const player = useAudioPlayer(null, { updateInterval: 100, ...options });
  const status = useAudioPlayerStatus(player);
  const [hasSource, setHasSource] = useState(false);
  const [isScrubbing, setIsScrubbing] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [scrubProgress, setScrubProgress] = useState(0);
  const [previewProgress, setPreviewProgress] = useState(0);
  const interactingRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const previewProgressRef = useRef(0);

  const previewDurationSec = Math.max(0, durationMs) / 1000;
  const audioReady = hasSource && status.isLoaded && !status.error;
  const isLoading = hasSource && !status.isLoaded && !status.error;
  const durationSec =
    audioReady && status.duration > 0 ? status.duration : previewDurationSec;
  const holdingScrub = isScrubbing || isSeeking;
  const liveProgress = audioReady
    ? durationSec > 0
      ? status.currentTime / durationSec
      : 0
    : previewProgress;
  const progress = holdingScrub ? scrubProgress : liveProgress;
  const positionSec = holdingScrub
    ? scrubProgress * durationSec
    : audioReady
      ? status.currentTime
      : previewProgress * durationSec;

  if (!audioReady) {
    previewProgressRef.current = previewProgress;
  }

  const startPlayback = useCallback(
    async (fromPreview: boolean) => {
      if (fromPreview) {
        const progress = previewProgressRef.current;
        if (progress >= 0.99) {
          setPreviewProgress(0);
          await player.seekTo(0);
        } else {
          const seekTo = progress * durationSec;
          if (seekTo > 0.05) {
            await player.seekTo(seekTo);
          }
        }
        player.play();
        return;
      }

      const atEnd =
        durationSec > 0 && status.currentTime >= durationSec - 0.1;
      if (atEnd) {
        await player.seekTo(0);
      }
      player.play();
    },
    [durationSec, player, status.currentTime],
  );

  const togglePlayback = useCallback(() => {
    if (isLoading) return;

    if (status.playing) {
      player.pause();
      return;
    }

    if (!hasSource || status.error) {
      pendingPlayRef.current = true;
      player.replace(source);
      setHasSource(true);
      if (player.isLoaded) {
        pendingPlayRef.current = false;
        void startPlayback(true);
      }
      return;
    }

    if (!status.isLoaded) return;

    void startPlayback(false);
  }, [
    hasSource,
    isLoading,
    player,
    source,
    startPlayback,
    status.error,
    status.isLoaded,
    status.playing,
  ]);

  useEffect(() => {
    if (!pendingPlayRef.current) return;

    if (status.error) {
      pendingPlayRef.current = false;
      setHasSource(false);
      return;
    }

    if (!hasSource || !status.isLoaded) return;

    pendingPlayRef.current = false;
    void startPlayback(true);
  }, [hasSource, startPlayback, status.error, status.isLoaded]);

  const skipBy = useCallback(
    (delta: number) => {
      const current = audioReady
        ? status.currentTime
        : previewProgress * durationSec;
      const next = Math.min(
        Math.max(current + delta, 0),
        durationSec || current + delta,
      );

      if (!audioReady) {
        setPreviewProgress(durationSec > 0 ? next / durationSec : 0);
        return;
      }

      void player.seekTo(next);
    },
    [audioReady, durationSec, player, previewProgress, status.currentTime],
  );

  const handleProgressChange = useCallback(
    (next: number) => {
      setScrubProgress(next);

      if (!audioReady) {
        setPreviewProgress(next);
        return;
      }

      if (!interactingRef.current && durationSec > 0) {
        setIsSeeking(true);
        void player.seekTo(next * durationSec);
      }
    },
    [audioReady, durationSec, player],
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
                isLoading
                  ? t("note.audioPlayer.loading")
                  : status.playing
                    ? t("compose.pause")
                    : t("compose.play"),
              ),
            ]}
          >
            {isLoading ? (
              <ProgressView
                modifiers={[
                  progressViewStyle("circular"),
                  tint(color.label),
                  frame({
                    width: playbackControl.icon,
                    height: playbackControl.icon,
                  }),
                ]}
              />
            ) : (
              <Image
                systemName={status.playing ? "pause.fill" : "play.fill"}
                size={playbackControl.icon}
              />
            )}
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
