import type { LiveActivity } from "expo-widgets";

import { liveActivity } from "@/constants/tokens";
import i18n from "@/i18n";

import { prepareWidgetImages, widgetImages } from "../widget-images";
import { formatElapsed } from "./format-elapsed";
import RecordingActivity, {
  type RecordingActivityProps,
} from "./recording-activity";

export const STOP_RECORDING_TARGET = "stop-recording";

const HOUR = 3600;
/** Tries to start one, for a recording. The next is a check of the recorder later. */
const MAX_TRIES = 10;

let current: LiveActivity<RecordingActivityProps> | null = null;
let lastKey = "";
let tries = 0;
/** Updates go out in order. Starting and ending never wait for one. */
let updates: Promise<void> = Promise.resolve();

function report(error: unknown) {
  console.error("The Live Activity failed", error);
}

/**
 * Shows the recording on the Lock Screen and in the Dynamic Island. The system
 * counts the seconds itself, so this only sends something when it pauses,
 * resumes, or gets to an hour. Recording works without a Live Activity.
 */
export function showRecordingActivity(seconds: number, paused: boolean) {
  const long = seconds >= HOUR;
  const key = `${paused}:${long}`;
  if (key === lastKey) return;

  // The recorder is checked again soon, with the images ready by then.
  const images = widgetImages();
  if (!images) {
    void prepareWidgetImages();
    return;
  }

  const props: RecordingActivityProps = {
    iconUri: images.icon ?? undefined,
    logoUri: images.logo ?? undefined,
    status: i18n.t(paused ? "liveActivity.paused" : "liveActivity.recording"),
    paused,
    startedAt: Date.now() - seconds * 1000,
    elapsed: formatElapsed(Math.floor(seconds)),
    long,
    stopLabel: i18n.t("liveActivity.stop"),
    stopTarget: STOP_RECORDING_TARGET,
    style: liveActivity,
  };

  const activity = current;
  if (activity) {
    lastKey = key;
    updates = updates.then(() => activity.update(props)).catch(report);
    return;
  }

  if (tries >= MAX_TRIES) return;
  tries += 1;
  try {
    // Throws if Live Activities are turned off for the app, or iOS is not ready.
    current = RecordingActivity.start(props);
    lastKey = key;
  } catch (error) {
    if (tries === MAX_TRIES) report(error);
  }
}

/** Shows one without a recording. For the development tools. */
export async function previewRecordingActivity(seconds: number, paused: boolean) {
  await prepareWidgetImages();
  showRecordingActivity(seconds, paused);
}

/**
 * Also ends one left by a recording that the app was closed during. Nothing
 * waits for it: iOS can take long, and the next recording needs its own.
 */
export function endRecordingActivity() {
  current = null;
  lastKey = "";
  tries = 0;
  updates = Promise.resolve();
  try {
    for (const activity of RecordingActivity.getInstances()) {
      activity.end("immediate").catch(report);
    }
  } catch (error) {
    report(error);
  }
}
