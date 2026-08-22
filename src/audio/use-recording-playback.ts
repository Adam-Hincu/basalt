import { useAudioPlayer } from "expo-audio";
import { useCallback, useRef } from "react";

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

      const switched = loadedSource.current !== target;
      ensureLoaded(target);
      if (uri != null || switched) {
        player.seekTo(0);
      }
      player.play();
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

    ensureLoaded(source);
    player.seekTo(0);
    player.play();
  }, [ensureLoaded, player, source]);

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
  };
}
