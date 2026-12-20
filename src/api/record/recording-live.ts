import { addUserInteractionListener, type LiveActivity } from "expo-widgets";

import { activityIcons } from "@/api/basalt-api/activity";
import i18n from "@/i18n";

import RecordingActivity, { type RecordingActivityProps } from "./recording-activity";
import { getSnapshot, subscribe, timerAnchor, togglePause, type RecordingSnapshot } from "./recorder";

export const RECORDING_TOGGLE_TARGET = "recording-toggle";
export const RECORDING_STOP_TARGET = "recording-stop";
const DEEP_LINK = "basalt://";

let started = false;
let instance: LiveActivity<RecordingActivityProps> | null = null;
let lastKey = "";
let chain: Promise<void> = Promise.resolve();

/**
 * Mirrors the recorder on the Lock Screen and in the Dynamic Island. The timer
 * runs in the system, so the app can sleep while it keeps counting.
 *
 * `onStop` saves the recording; it is passed in to keep this module free of
 * the notes store.
 */
export function startRecordingActivity(onStop: () => void) {
  if (started) return;
  started = true;

  addUserInteractionListener((event) => {
    if (event.target === RECORDING_TOGGLE_TARGET) {
      void togglePause();
    } else if (event.target === RECORDING_STOP_TARGET) {
      onStop();
    }
  });

  subscribe(() => schedule(getSnapshot()));
  // An activity left over from a session the system ended has nothing behind it.
  schedule(getSnapshot());
}

function schedule(state: RecordingSnapshot) {
  chain = chain.then(() => sync(state)).catch(() => {});
}

async function sync(state: RecordingSnapshot) {
  const live = state.phase === "recording" || state.phase === "paused";
  if (!live) {
    lastKey = "";
    await endAll();
    return;
  }

  const icons = await activityIcons();
  if (!icons) return;

  const paused = state.phase === "paused";
  const anchor = timerAnchor(state);
  const props: RecordingActivityProps = {
    ...icons,
    title: i18n.t("compose.title"),
    subtitle: i18n.t(paused ? "compose.paused" : "compose.recording"),
    timerStart: anchor.lower,
    pausedAt: anchor.pausedAt ?? 0,
  };
  // Re-anchoring the timer on every tick would make it jitter: only phase changes update it.
  const key = `${state.phase}:${state.startedAt}`;
  if (key === lastKey && instance) return;
  lastKey = key;

  instance ??= RecordingActivity.getInstances()[0] ?? null;
  try {
    if (instance) {
      await instance.update(props);
    } else {
      instance = RecordingActivity.start(props, DEEP_LINK);
    }
  } catch {
    // Live Activities disabled in Settings, or the limit was hit.
    instance = null;
  }
}

async function endAll() {
  const all = [instance, ...RecordingActivity.getInstances()].filter(
    (item): item is LiveActivity<RecordingActivityProps> => item != null,
  );
  instance = null;
  const seen = new Set<string>();
  await Promise.all(
    all.map(async (activity) => {
      const id = activity.getId();
      if (seen.has(id)) return;
      seen.add(id);
      try {
        await activity.end("immediate");
      } catch {
        // Already gone.
      }
    }),
  );
}
