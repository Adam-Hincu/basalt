import { useSyncExternalStore } from "react";

import { getLevels, getSnapshot, subscribe, subscribeLevels } from "./recorder";

/** The recorder's phase and timing. */
export function useRecording() {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

/** Recent input levels (0…1, oldest first) for the waveform. */
export function useLevels() {
  return useSyncExternalStore(subscribeLevels, getLevels, getLevels);
}
