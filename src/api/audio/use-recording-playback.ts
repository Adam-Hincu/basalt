import { useAudioPlayer } from "expo-audio";
import { useCallback, useRef } from "react";

import { configureAudioForPlayback } from "./permissions";
import type { RecordingPlayback } from "./types";

export function useRecordingPlayback(source: string | null): RecordingPlayback {
  const player = useAudioPlayer(null);
  const loadedSource = useRef<string | null>(null);

  const ensureLoaded = useCallback(
    (uri: string) => {
      if (loadedSource.current === uri) {
        return;
      }

      player.replace(uri);
      loadedSource.current = uri;
    },
    [player],
  );

  const play = useCallback(
    (uri?: string) => {
      const target = uri ?? source;
      if (!target) {
        return;
      }

      void (async () => {
        try {
          await configureAudioForPlayback();

          const switched = loadedSource.current !== target;
          ensureLoaded(target);
          if (uri != null || switched) {
            await player.seekTo(0);
          }
          player.play();
        } catch (playError) {
          console.error("[recording] Failed to play take", playError);
        }
      })();
    },
    [ensureLoaded, player, source],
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
        ensureLoaded(source);
        await player.seekTo(0);
        player.play();
      } catch (replayError) {
        console.error("[recording] Failed to replay take", replayError);
      }
    })();
  }, [ensureLoaded, player, source]);

  const seek = useCallback(
    (seconds: number) => {
      void player.seekTo(seconds);
    },
    [player],
  );

  return {
    status: {
      playing: player.playing,
      currentTime: player.currentTime,
      duration: player.duration,
      isLoaded: loadedSource.current === source,
    },
    isReady: source != null,
    play,
    pause,
    replay,
    seek,
  };
}
