import {
  AudioModule,
  AudioQuality,
  IOSOutputFormat,
  setAudioModeAsync,
  type AudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { Directory, File, Paths } from "expo-file-system";
import { AppState } from "react-native";

import { fail, fromUnknown, ok, permissionDenied } from "./error";
import { getPermission } from "./permission";
import type { MicrophonePermission, RecordError, RecordResult } from "./types";

/**
 * Voice-tuned AAC: mono at 64 kbps is transparent for speech and keeps an hour
 * of audio near 30 MB, which matters for the upload.
 */
const VOICE: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 64000,
  isMeteringEnabled: true,
  android: { outputFormat: "mpeg4", audioEncoder: "aac" },
  ios: {
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  web: { mimeType: "audio/webm", bitsPerSecond: 64000 },
};

export const RECORDING_MIME_TYPE = "audio/mp4";
export const RECORDING_FILE_NAME = "recording.m4a";

/** How many level samples the waveform keeps. */
export const LEVEL_HISTORY = 48;
const FOREGROUND_TICK_MS = 80;
const BACKGROUND_TICK_MS = 1000;
/** dBFS treated as silence. */
const FLOOR_DB = -55;

export type RecordingPhase = "idle" | "starting" | "recording" | "paused" | "stopping";

export type RecordingSnapshot = {
  phase: RecordingPhase;
  /** Wall-clock time the session started. */
  startedAt: number | null;
  /** Milliseconds captured before the current segment. */
  elapsedBefore: number;
  /** Wall-clock start of the running segment; null while paused. */
  segmentStartedAt: number | null;
  /** Wall-clock time of the pause; null while recording. */
  pausedAt: number | null;
  /** True when the system paused us (a call, Siri, another app). */
  interrupted: boolean;
};

/**
 * Bounds for a SwiftUI timer `Text`, so it counts by itself between renders:
 * it starts at `lower` and, while paused, freezes at `pausedAt`.
 */
export function timerAnchor(state: RecordingSnapshot): { lower: number; pausedAt: number | null } {
  if (state.segmentStartedAt != null) {
    return { lower: state.segmentStartedAt - state.elapsedBefore, pausedAt: null };
  }
  const pausedAt = state.pausedAt ?? state.startedAt ?? 0;
  return { lower: pausedAt - state.elapsedBefore, pausedAt };
}

export type FinishedRecording = {
  uri: string;
  durationMs: number;
  startedAt: Date;
};

const IDLE: RecordingSnapshot = {
  phase: "idle",
  startedAt: null,
  elapsedBefore: 0,
  segmentStartedAt: null,
  pausedAt: null,
  interrupted: false,
};

let recorder: AudioRecorder | null = null;
let snapshot: RecordingSnapshot = IDLE;
let levels: number[] = new Array(LEVEL_HISTORY).fill(0);
let ticker: ReturnType<typeof setInterval> | null = null;
let tickEvery = 0;
let queue: Promise<unknown> = Promise.resolve();
const listeners = new Set<() => void>();
const levelListeners = new Set<() => void>();

function enqueue<T>(work: () => Promise<RecordResult<T>>): Promise<RecordResult<T>> {
  const next = queue.then(work, work);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next.then(
    (result) => result,
    (cause) => fail(fromUnknown(cause)),
  );
}

function set(next: Partial<RecordingSnapshot>) {
  snapshot = { ...snapshot, ...next };
  for (const listener of [...listeners]) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getSnapshot(): RecordingSnapshot {
  return snapshot;
}

export function subscribeLevels(listener: () => void) {
  levelListeners.add(listener);
  return () => {
    levelListeners.delete(listener);
  };
}

/** Recent input levels, oldest first, each 0…1. */
export function getLevels(): number[] {
  return levels;
}

/** Milliseconds recorded so far, counting pauses out. */
export function elapsedMs(state: RecordingSnapshot = snapshot, now = Date.now()): number {
  const running = state.segmentStartedAt == null ? 0 : Math.max(0, now - state.segmentStartedAt);
  return state.elapsedBefore + running;
}

export function isRecording(): boolean {
  return snapshot.phase === "recording" || snapshot.phase === "paused";
}

function normalize(db: number | undefined): number {
  if (db == null || !Number.isFinite(db)) return 0;
  const clamped = Math.min(0, Math.max(FLOOR_DB, db));
  const linear = (clamped - FLOOR_DB) / -FLOOR_DB;
  // Ease so quiet speech still moves the bars.
  return Math.pow(linear, 1.6);
}

function pushLevel(value: number) {
  levels = [...levels.slice(1), value];
  for (const listener of [...levelListeners]) listener();
}

function tick() {
  const current = recorder;
  if (!current) return;
  let status;
  try {
    status = current.getStatus();
  } catch {
    return;
  }

  if (snapshot.phase === "recording") {
    if (!status.isRecording) {
      // The system took the microphone. Hold what we have as a pause.
      const now = Date.now();
      set({
        phase: "paused",
        elapsedBefore: elapsedMs(snapshot, now),
        segmentStartedAt: null,
        pausedAt: now,
        interrupted: true,
      });
      pushLevel(0);
      return;
    }
    if (AppState.currentState === "active") {
      pushLevel(normalize(status.metering));
    }
  }
}

function startTicker() {
  const every = AppState.currentState === "active" ? FOREGROUND_TICK_MS : BACKGROUND_TICK_MS;
  if (ticker && every === tickEvery) return;
  stopTicker();
  tickEvery = every;
  ticker = setInterval(tick, every);
}

function stopTicker() {
  if (ticker) clearInterval(ticker);
  ticker = null;
  tickEvery = 0;
}

AppState.addEventListener("change", () => {
  if (ticker) startTicker();
});

async function enableSession(): Promise<RecordResult<undefined>> {
  try {
    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
      allowsBackgroundRecording: true,
      shouldPlayInBackground: false,
    });
    return ok(undefined);
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}

/** Native audio calls can stall when the session is being torn down; never wait forever. */
const TEARDOWN_TIMEOUT_MS = 4000;

function withTimeout<T>(work: Promise<T>): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(undefined), TEARDOWN_TIMEOUT_MS);
    work.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (cause) => {
        clearTimeout(timer);
        reject(cause);
      },
    );
  });
}

async function teardown(): Promise<RecordError | undefined> {
  stopTicker();
  const current = recorder;
  recorder = null;
  let error: RecordError | undefined;

  if (current) {
    try {
      if (current.isRecording || snapshot.phase === "paused") {
        await withTimeout(current.stop());
      }
    } catch (cause) {
      error = fromUnknown(cause);
    }
    try {
      current.release();
    } catch {
      // Already released.
    }
  }

  try {
    await withTimeout(setAudioModeAsync({ allowsRecording: false, allowsBackgroundRecording: false }));
  } catch (cause) {
    error ??= fromUnknown(cause);
  }
  return error;
}

async function startLocked(): Promise<RecordResult<MicrophonePermission>> {
  if (isRecording()) {
    return ok({ granted: true, status: "granted" });
  }
  const permission = await getPermission();
  if (!permission.ok) return permission;
  if (permission.data.status !== "granted") {
    return permissionDenied(permission.data.status);
  }

  set({ ...IDLE, phase: "starting" });
  levels = new Array(LEVEL_HISTORY).fill(0);

  if (recorder) await teardown();

  const session = await enableSession();
  if (!session.ok) {
    set(IDLE);
    return session;
  }

  try {
    // eslint-disable-next-line import/namespace -- AudioRecorder is a native class on the module.
    const next = new AudioModule.AudioRecorder(VOICE);
    recorder = next;
    await next.prepareToRecordAsync(VOICE);

    let status = next.getStatus();
    if (status.mediaServicesDidReset || !status.canRecord) {
      await next.prepareToRecordAsync(VOICE);
      status = next.getStatus();
    }
    if (status.mediaServicesDidReset || !status.canRecord) {
      await teardown();
      set(IDLE);
      return fail({
        code: status.mediaServicesDidReset ? "interrupted" : "unavailable",
        message: "The recorder is not ready to capture audio.",
      });
    }

    next.record();
    if (!next.isRecording) {
      await teardown();
      set(IDLE);
      return fail({ code: "unavailable", message: "Microphone recording did not start." });
    }

    const now = Date.now();
    set({ phase: "recording", startedAt: now, elapsedBefore: 0, segmentStartedAt: now, pausedAt: null, interrupted: false });
    startTicker();
    return permission;
  } catch (cause) {
    await teardown();
    set(IDLE);
    return fail(fromUnknown(cause));
  }
}

async function pauseLocked(): Promise<RecordResult<undefined>> {
  if (snapshot.phase !== "recording" || !recorder) return ok(undefined);
  try {
    recorder.pause();
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
  const now = Date.now();
  set({ phase: "paused", elapsedBefore: elapsedMs(snapshot, now), segmentStartedAt: null, pausedAt: now, interrupted: false });
  pushLevel(0);
  return ok(undefined);
}

async function resumeLocked(): Promise<RecordResult<undefined>> {
  if (snapshot.phase !== "paused" || !recorder) return ok(undefined);
  const session = await enableSession();
  if (!session.ok) return session;
  try {
    recorder.record();
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
  if (!recorder.isRecording) {
    return fail({ code: "unavailable", message: "Microphone recording did not resume." });
  }
  set({ phase: "recording", segmentStartedAt: Date.now(), pausedAt: null, interrupted: false });
  startTicker();
  return ok(undefined);
}

async function finishLocked(): Promise<RecordResult<FinishedRecording | null>> {
  const current = recorder;
  if (!current || !isRecording()) {
    return ok(null);
  }
  const startedAt = new Date(snapshot.startedAt ?? Date.now());
  let durationMs = elapsedMs();
  try {
    const status = current.getStatus();
    if (status.durationMillis > 0) durationMs = status.durationMillis;
  } catch {
    // Fall back to wall-clock time.
  }
  set({ phase: "stopping", segmentStartedAt: null, elapsedBefore: durationMs });
  const error = await teardown();
  const uri = current.uri;
  set(IDLE);

  if (!uri) {
    return fail(error ?? { code: "io", message: "The recording file is missing." });
  }
  const file = new File(uri);
  if (!file.exists || (file.size ?? 0) === 0) {
    return fail(error ?? { code: "io", message: "The recording is empty." });
  }
  return ok({ uri: file.uri, durationMs, startedAt });
}

async function discardLocked(): Promise<RecordResult<undefined>> {
  const current = recorder;
  if (!current) {
    set(IDLE);
    return ok(undefined);
  }
  set({ phase: "stopping" });
  await teardown();
  removeQuietly(current.uri);
  set(IDLE);
  return ok(undefined);
}

function removeQuietly(uri: string | null) {
  if (!uri) return;
  try {
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch {
    // Best effort.
  }
}

/** Starts capture. Never prompts: ask for permission first. */
export function start(): Promise<RecordResult<MicrophonePermission>> {
  return enqueue(startLocked);
}

export function pause(): Promise<RecordResult<undefined>> {
  return enqueue(pauseLocked);
}

export function resume(): Promise<RecordResult<undefined>> {
  return enqueue(resumeLocked);
}

export function togglePause(): Promise<RecordResult<undefined>> {
  return snapshot.phase === "paused" ? resume() : pause();
}

/** Stops and returns the finished file, or null when nothing was recording. */
export function finish(): Promise<RecordResult<FinishedRecording | null>> {
  return enqueue(finishLocked);
}

/** Stops and deletes the recording. */
export function discard(): Promise<RecordResult<undefined>> {
  return enqueue(discardLocked);
}

/** @deprecated Use `discard()` or `finish()`. */
export function stop(): Promise<RecordResult<undefined>> {
  return discard();
}

/**
 * Deletes recordings left behind when the app was terminated mid-session.
 * AAC files cut off before `stop()` have no index and cannot be played.
 */
export function sweepAbandoned() {
  if (isRecording()) return;
  for (const folder of ["Audio", "ExpoAudio"]) {
    try {
      const dir = new Directory(Paths.cache, folder);
      if (!dir.exists) continue;
      for (const entry of dir.list()) {
        if (entry instanceof File && entry.name.endsWith(".m4a")) {
          removeQuietly(entry.uri);
        }
      }
    } catch {
      // Best effort.
    }
  }
}
