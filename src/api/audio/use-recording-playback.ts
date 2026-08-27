import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";

import { configureAudioForPlayback } from "./permissions";
import type { RecordingPlayback } from "./types";

const PLAYBACK_OPTIONS = { updateInterval: 100 } as const;
const LOAD_TIMEOUT_MS = 8000;

function isAtEnd(currentTime: number, duration: number): boolean {
  return duration > 0 && currentTime >= duration - 0.05;
}

export function useRecordingPlayback(source: string | null): RecordingPlayback {
  const player = useAudioPlayer(null, PLAYBACK_OPTIONS);
  const status = useAudioPlayerStatus(player);
  const loadedSource = useRef<string | null>(null);
  const loadedWaiter = useRef<(() => void) | null>(null);
  const busyRef = useRef(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState(false);

  const setBusy = useCallback((next: boolean) => {
    busyRef.current = next;
    setIsBusy(next);
  }, []);

  useEffect(() => {
    loadedSource.current = null;
    loadedWaiter.current?.();
    loadedWaiter.current = null;
    setBusy(false);
  }, [setBusy, source]);

  useEffect(() => {
    if (!status.isLoaded || loadedWaiter.current == null) {
      return;
    }

    const settle = loadedWaiter.current;
    loadedWaiter.current = null;
    settle();
  }, [status.isLoaded]);

  const ensureLoaded = useCallback(
    async (target: string) => {
      if (loadedSource.current === target && status.isLoaded) {
        return;
      }

      const ready = new Promise<void>((resolve) => {
        loadedWaiter.current = resolve;
      });
      player.replace({ uri: target });
      loadedSource.current = target;
      await Promise.race([
        ready,
        new Promise<void>((resolve) => {
          setTimeout(resolve, LOAD_TIMEOUT_MS);
        }),
      ]);
      loadedWaiter.current = null;
    },
    [player, status.isLoaded],
  );

  const play = useCallback(
    (uri?: string) => {
      const target = uri ?? source;
      if (!target || busyRef.current) {
        return;
      }

      void (async () => {
        setError(false);
        try {
          if (loadedSource.current === target) {
            await configureAudioForPlayback();
            if (isAtEnd(player.currentTime, player.duration)) {
              await player.seekTo(0);
            }
            player.play();
            return;
          }

          setBusy(true);
          await configureAudioForPlayback();
          await ensureLoaded(target);
          if (isAtEnd(player.currentTime, player.duration)) {
            await player.seekTo(0);
          }
          player.play();
        } catch (playError) {
          console.error("[recording] Failed to play take", playError);
          loadedSource.current = null;
          setError(true);
        } finally {
          setBusy(false);
        }
      })();
    },
    [ensureLoaded, player, setBusy, source],
  );

  const pause = useCallback(() => {
    if (busyRef.current) {
      return;
    }
    player.pause();
  }, [player]);

  const replay = useCallback(() => {
    if (!source || busyRef.current) {
      return;
    }

    void (async () => {
      setError(false);
      try {
        const needsLoad = loadedSource.current !== source;
        if (needsLoad) {
          setBusy(true);
        }
        await configureAudioForPlayback();
        await ensureLoaded(source);
        await player.seekTo(0);
        player.play();
      } catch (replayError) {
        console.error("[recording] Failed to replay take", replayError);
        loadedSource.current = null;
        setError(true);
      } finally {
        setBusy(false);
      }
    })();
  }, [ensureLoaded, player, setBusy, source]);

  const seek = useCallback(
    (seconds: number) => {
      if (loadedSource.current == null) {
        return;
      }
      void player.seekTo(Math.max(0, seconds));
    },
    [player],
  );

  const clearError = useCallback(() => {
    setError(false);
  }, []);

  return {
    status: {
      playing: status.playing,
      currentTime: status.currentTime,
      duration: status.duration,
      isLoaded: status.isLoaded,
      isBusy,
      error,
    },
    isReady: source != null,
    play,
    pause,
    replay,
    seek,
    clearError,
  };
}
