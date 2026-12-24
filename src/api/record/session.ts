import { addUserInteractionListener } from "expo-widgets";
import { useSyncExternalStore } from "react";

import { prepareWidgetImages } from "../widget-images";
import {
  endRecordingActivity,
  showRecordingActivity,
  STOP_RECORDING_TARGET,
} from "./live-activity";
import { getPermission, requestPermission } from "./permission";
import {
  getActiveRecorder,
  isBroken,
  pause,
  resume,
  start,
  stop,
} from "./recorder";
import type { RecordedFile } from "./types";

/** The button a recording was started from. Its sheet is the one that shows. */
export type RecordingSource = "sidebar" | "header";

export type RecordingPhase =
  /** The first time: what the microphone is for, before iOS asks. */
  | "intro"
  /** iOS asks right now. */
  | "asking"
  | "starting"
  | "recording"
  /** The microphone is off for Basalt. */
  | "denied"
  /** Could not start. */
  | "failed"
  /** Ended by itself. What there was is saved. */
  | "broken";

export type RecordingSession = {
  /** Null when there is no recording. */
  source: RecordingSource | null;
  phase: RecordingPhase;
  paused: boolean;
  /** Paused by something else, like a phone call. */
  interrupted: boolean;
  /** Length of what was saved, once broken. */
  seconds: number;
};

/** Where a finished recording goes. */
export type RecordingTarget = {
  /** Returns its id. */
  save: (file: RecordedFile) => string;
  open: (id: string) => void;
};

/** How often the recorder is checked for a pause that was not ours. */
const WATCH_MS = 500;
/** Shorter than this was a slip of the finger. */
const MIN_SECONDS = 1;
/** Goes on without the sheet if it never says that it closed. */
const CLOSE_TIMEOUT_MS = 1500;

const idle: RecordingSession = {
  source: null,
  phase: "starting",
  paused: false,
  interrupted: false,
  seconds: 0,
};

let session = idle;
let target: RecordingTarget | null = null;
let savedId: string | null = null;
/** Tells a start that is still waiting whether it was stopped meanwhile. */
let run = 0;
/** The permission is being read, before anything shows. */
let opening = false;
let pausedByUs = false;
let watch: ReturnType<typeof setInterval> | undefined;
/** Ends the wait for the sheet to be gone. */
let onSheetClosed: (() => void) | undefined;
const listeners = new Set<() => void>();

function setSession(next: Partial<RecordingSession>) {
  const merged = { ...session, ...next };
  const keys = Object.keys(merged) as (keyof RecordingSession)[];
  if (keys.every((key) => merged[key] === session[key])) return;
  session = merged;
  for (const listener of listeners) listener();
}

/** Follows the recorder itself: a phone call pauses it without asking us. */
function sync() {
  const recorder = getActiveRecorder();
  if (!recorder || session.phase !== "recording") return;
  if (isBroken()) {
    void breakOff();
    return;
  }
  const paused = !recorder.isRecording;
  setSession({ paused, interrupted: paused && !pausedByUs });
  showRecordingActivity(recorder.currentTime, paused);
}

function stopWatching() {
  clearInterval(watch);
  endRecordingActivity();
}

async function save() {
  const stopped = await stop();
  const file = stopped.ok ? stopped.data : null;
  if (!file || !target || file.seconds < MIN_SECONDS) return null;
  return { id: target.save(file), seconds: file.seconds };
}

/** It will not go on, so keep what there is and say so. */
async function breakOff() {
  const id = ++run;
  stopWatching();
  const saved = await save();
  if (id !== run) return;
  savedId = saved?.id ?? null;
  setSession(
    saved
      ? { phase: "broken", seconds: saved.seconds, paused: false, interrupted: false }
      : { phase: "failed", paused: false, interrupted: false },
  );
}

async function capture(id: number) {
  pausedByUs = false;
  setSession({ phase: "starting", paused: false, interrupted: false });
  const started = await start();
  if (id !== run) return;
  if (!started.ok) {
    const denied =
      started.error.code === "permission" && started.error.status === "denied";
    setSession({ phase: denied ? "denied" : "failed" });
    return;
  }
  setSession({ phase: "recording" });
  sync();
  watch = setInterval(sync, WATCH_MS);
}

/**
 * Opens the record sheet: on the recording if Basalt may use the microphone, or
 * else on what to do about it. One at a time.
 */
export async function startRecording(source: RecordingSource) {
  if (session.source || opening) return;
  opening = true;
  const permission = await getPermission();
  opening = false;
  const status = permission.ok ? permission.data.status : "granted";
  const id = ++run;

  if (status === "undetermined") {
    setSession({ ...idle, source, phase: "intro" });
  } else if (status === "denied") {
    setSession({ ...idle, source, phase: "denied" });
  } else {
    setSession({ ...idle, source });
    void capture(id);
  }
}

/** iOS asks for the microphone. Its answer starts the recording or closes the sheet. */
export async function continueToMicrophone() {
  if (session.phase !== "intro") return;
  const id = run;
  setSession({ phase: "asking" });
  const permission = await requestPermission();
  if (id !== run) return;
  if (permission.ok && permission.data.granted) {
    void capture(id);
  } else {
    closeRecordSheet();
  }
}

export function retryRecording() {
  if (session.phase === "failed") void capture(run);
}

/** The sheet has finished closing. */
export function recordSheetClosed() {
  onSheetClosed?.();
}

/**
 * Resolves once the sheet has shrunk back into its button. Opening a page while
 * it still does makes the animation stutter.
 */
function sheetClosed() {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, CLOSE_TIMEOUT_MS);
    onSheetClosed = () => {
      clearTimeout(timer);
      resolve();
    };
  });
}

/**
 * Closes the sheet. A recording that is on ends, and opens on the main screen.
 * The recorder runs start and stop in order, so stopping mid-start is fine.
 */
export function closeRecordSheet() {
  if (!session.source) return;
  run += 1;
  const { phase } = session;
  savedId = null;
  setSession({ source: null });
  stopWatching();
  if (phase === "recording") {
    const closed = sheetClosed();
    void save().then(async (saved) => {
      if (!saved) return;
      await closed;
      target?.open(saved.id);
    });
  } else if (phase === "starting") {
    void stop();
  }
}

export const stopRecording = closeRecordSheet;

/** After it broke off: closes the sheet, and shows what was saved. */
export function openSavedRecording() {
  const id = savedId;
  const closed = sheetClosed();
  closeRecordSheet();
  if (id) void closed.then(() => target?.open(id));
}

export async function toggleRecordingPaused() {
  if (session.phase !== "recording") return;
  if (session.paused) {
    const resumed = await resume();
    if (resumed.ok) pausedByUs = false;
  } else {
    pausedByUs = true;
    await pause();
  }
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

/** Shows a state without a recording. For the development tools. */
export function previewRecordingSession(next: Partial<RecordingSession>) {
  setSession({ ...idle, ...next });
}

let listening = false;

/** Call once, as the app starts. */
export function setUpRecording(recordingTarget: RecordingTarget) {
  target = recordingTarget;
  if (listening) return;
  listening = true;
  endRecordingActivity();
  void prepareWidgetImages();
  addUserInteractionListener((event) => {
    if (event.target === STOP_RECORDING_TARGET && session.phase === "recording") {
      stopRecording();
    }
  });
}
