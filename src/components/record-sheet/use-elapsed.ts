import type { AudioRecorder } from "expo-audio";
import { useEffect, useState } from "react";

/** How often the elapsed time is read. Well under a second, so it never lags. */
const POLL_MS = 200;

/**
 * Whole seconds recorded so far. Reads the recorder's own clock, so pauses
 * are excluded. Only re-renders when the second changes. Keeps the last value
 * while the sheet closes, and starts again from zero the next time it opens.
 */
export function useElapsed(
  recorder: AudioRecorder | null,
  paused: boolean,
  presented: boolean,
) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (presented) {
      setSeconds(0);
    }
  }, [presented]);

  useEffect(() => {
    if (!recorder) {
      return;
    }
    const read = () => setSeconds(Math.floor(recorder.currentTime));
    read();
    if (paused) {
      return;
    }
    const timer = setInterval(read, POLL_MS);
    return () => clearInterval(timer);
  }, [recorder, paused]);

  return seconds;
}

/** `0:07`, `12:34`, `1:02:03`. */
export function formatElapsed(total: number) {
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = String(total % 60).padStart(2, "0");
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${seconds}`
    : `${minutes}:${seconds}`;
}
