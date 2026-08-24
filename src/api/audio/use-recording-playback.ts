import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useCallback, useEffect, useMemo } from "react";

import { configureAudioForPlayback } from "./permissions";
import type { RecordingPlayback } from "./types";

const PLAYBACK_OPTIONS = { updateInterval: 100 } as const;

function isAtEnd(currentTime: number, duration: number): boolean {
  return duration > 0 && currentTime >= duration - 0.05;
}

export function useRecordingPlayback(source: string | null): RecordingPlayback {
  const audioSource = useMemo(
    () => (source ? { uri: source } : null),
    [source],
  );
  const player = useAudioPlayer(audioSource, PLAYBACK_OPTIONS);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    if (!source) {
      return;
    }

    void configureAudioForPlayback().catch((error) => {
      console.warn("[recording] Failed to prepare playback audio mode", error);
    });
  }, [source]);

  const play = useCallback(
    (uri?: string) => {
      const target = uri ?? source;
      if (!target) {
        return;
      }

      void (async () => {
        try {
          await configureAudioForPlayback();
          if (uri != null && uri !== source) {
            player.replace({ uri });
          }
          if (isAtEnd(player.currentTime, player.duration)) {
            await player.seekTo(0);
          }
          player.play();
        } catch (playError) {
          console.error("[recording] Failed to play take", playError);
        }
      })();
    },
    [player, source],
  );

  const pause = useCallback(() => {
    player.pause();
  }, [player]);

  const replay = useCallback(() => {
    if (!source) {
      return;
    }

    void (async () => {
      try {
        await configureAudioForPlayback();
        await player.seekTo(0);
        player.play();
      } catch (replayError) {
        console.error("[recording] Failed to replay take", replayError);
      }
    })();
  }, [player, source]);

  const seek = useCallback(
    (seconds: number) => {
      void player.seekTo(Math.max(0, seconds));
    },
    [player],
  );

  return {
    status: {
      playing: status.playing,
      currentTime: status.currentTime,
      duration: status.duration,
      isLoaded: status.isLoaded,
    },
    isReady: source != null,
    play,
    pause,
    replay,
    seek,
  };
}
