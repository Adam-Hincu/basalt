import { addUserInteractionListener } from "expo-widgets";
import { useSyncExternalStore } from "react";

import {
  endRecordingActivity,
  showRecordingActivity,
  STOP_RECORDING_TARGET,
} from "./live-activity";
import { getPermission, requestPermission } from "./permission";
import { getActiveRecorder, pause, resume, start, stop } from "./recorder";

/** The button a recording was started from. Its sheet is the one that shows. */
export type RecordingSource = "sidebar" | "header";

export type RecordingSession = {
  /** Null when there is no recording. */
  source: RecordingSource | null;
  paused: boolean;
};

/** How often the recorder is checked for a pause that was not ours. */
const WATCH_MS = 500;

const idle: RecordingSession = { source: null, paused: false };

let session = idle;
/** Tells a start that is still waiting whether it was stopped meanwhile. */
let run = 0;
let watch: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function setSession(next: RecordingSession) {
  if (next.source === session.source && next.paused === session.paused) return;
  session = next;
  for (const listener of listeners) listener();
}

/** Follows the recorder itself: a phone call pauses it without asking us. */
function sync() {
  const recorder = getActiveRecorder();
  if (!recorder || !session.source) return;
  const paused = !recorder.isRecording;
  setSession({ source: session.source, paused });
  showRecordingActivity(recorder.currentTime, paused);
}

async function begin(id: number) {
  const permission = await getPermission();
  if (permission.ok && permission.data.status === "undetermined") {
    await requestPermission();
  }
  if (id !== run) return;

  const started = await start();
  if (id !== run || !started.ok) return;
  sync();
  watch = setInterval(sync, WATCH_MS);
}

/** Opens the record sheet and starts recording. One at a time. */
export function startRecording(source: RecordingSource) {
  if (session.source) return;
  run += 1;
  setSession({ source, paused: false });
  void begin(run);
}

/** The recorder runs start and stop in order, so stopping mid-start is fine. */
export function stopRecording() {
  if (!session.source) return;
  run += 1;
  clearInterval(watch);
  setSession(idle);
  void stop();
  endRecordingActivity();
}

export async function toggleRecordingPaused() {
  await (session.paused ? resume() : pause());
  sync();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useRecordingSession() {
  return useSyncExternalStore(subscribe, () => session);
}

let listening = false;

/** Call once, as the app starts. */
export function setUpRecording() {
  if (listening) return;
  listening = true;
  endRecordingActivity();
  addUserInteractionListener((event) => {
    if (event.target === STOP_RECORDING_TARGET) stopRecording();
  });
}
