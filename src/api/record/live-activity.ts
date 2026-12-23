import type { LiveActivity } from "expo-widgets";

import { liveActivity } from "@/constants/tokens";
import i18n from "@/i18n";

import { formatElapsed } from "./format-elapsed";
import RecordingActivity, {
  type RecordingActivityProps,
} from "./recording-activity";

export const STOP_RECORDING_TARGET = "stop-recording";

const HOUR = 3600;

let current: LiveActivity<RecordingActivityProps> | null = null;
let lastKey = "";
let queue: Promise<void> = Promise.resolve();

/** In order, and never in the way: recording works without a Live Activity. */
function enqueue(work: () => Promise<void> | void) {
  queue = queue
    .then(work)
    .catch((error) => console.error("The Live Activity failed", error));
}

/**
 * Shows the recording on the Lock Screen and in the Dynamic Island. The system
 * counts the seconds itself, so this only sends something when it pauses,
 * resumes, or gets to an hour.
 */
export function showRecordingActivity(seconds: number, paused: boolean) {
  const long = seconds >= HOUR;
  const key = `${paused}:${long}`;
  if (key === lastKey) return;
  lastKey = key;

  const props: RecordingActivityProps = {
    status: i18n.t(paused ? "liveActivity.paused" : "liveActivity.recording"),
    paused,
    startedAt: Date.now() - seconds * 1000,
    elapsed: formatElapsed(Math.floor(seconds)),
    long,
    stopLabel: i18n.t("liveActivity.stop"),
    stopTarget: STOP_RECORDING_TARGET,
    style: liveActivity,
  };
  enqueue(async () => {
    if (current) await current.update(props);
    // Throws if Live Activities are turned off for the app.
    else current = RecordingActivity.start(props);
  });
}

/** Also ends one left by a recording that the app was closed during. */
export function endRecordingActivity() {
  lastKey = "";
  enqueue(async () => {
    current = null;
    await Promise.allSettled(
      RecordingActivity.getInstances().map((activity) =>
        activity.end("immediate"),
      ),
    );
  });
}
