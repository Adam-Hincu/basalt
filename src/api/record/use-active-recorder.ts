import { useSyncExternalStore } from "react";

import { getActiveRecorder, subscribeActiveRecorder } from "./recorder";

/** The recorder currently capturing, or `null`. Re-renders when it changes. */
export function useActiveRecorder() {
  return useSyncExternalStore(subscribeActiveRecorder, getActiveRecorder);
}
