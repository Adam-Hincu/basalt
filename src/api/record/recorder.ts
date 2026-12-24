import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  type AudioRecorder,
} from "expo-audio";

import { fail, fromUnknown, ok, permissionDenied } from "./error";
import { getPermission } from "./permission";
import type {
  MicrophonePermission,
  RecordError,
  RecordedFile,
  RecordResult,
} from "./types";

/** High quality, with metering on so the waveform can read live levels. */
const options = { ...RecordingPresets.HIGH_QUALITY, isMeteringEnabled: true };

let recorder: AudioRecorder | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** The recorder the UI may meter: set once capture starts, `null` otherwise. */
let active: AudioRecorder | null = null;
const listeners = new Set<() => void>();

function setActive(next: AudioRecorder | null) {
  if (active === next) {
    return;
  }
  active = next;
  for (const listener of listeners) {
    listener();
  }
}

function enqueue<T>(
  work: () => Promise<RecordResult<T>>,
): Promise<RecordResult<T>> {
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

function capture(error: RecordError | undefined, cause: unknown): RecordError {
  const next = fromUnknown(cause);
  if (!error) {
    return next;
  }
  return { ...error, cause: next };
}

async function enableSession(): Promise<RecordResult<undefined>> {
  try {
    await setAudioModeAsync({
      allowsRecording: true,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
      // Goes on behind the Lock Screen, where the Live Activity shows it.
      allowsBackgroundRecording: true,
      shouldPlayInBackground: false,
    });
    return ok(undefined);
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}

async function teardown(): Promise<RecordResult<undefined>> {
  const current = recorder;
  recorder = null;
  setActive(null);
  let error: RecordError | undefined;

  if (current?.isRecording) {
    try {
      await current.stop();
    } catch (cause) {
      error = capture(error, cause);
    }
  }

  if (current) {
    try {
      current.release();
    } catch (cause) {
      error = capture(error, cause);
    }
  }

  try {
    await setAudioModeAsync({ allowsRecording: false });
  } catch (cause) {
    error = capture(error, cause);
  }

  return error ? fail(error) : ok(undefined);
}

async function failAfterTeardown(
  error: RecordError,
): Promise<RecordResult<never>> {
  const cleaned = await teardown();
  if (!cleaned.ok) {
    return fail({ ...error, cause: cleaned.error });
  }
  return fail(error);
}

async function startLocked(): Promise<RecordResult<MicrophonePermission>> {
  const permission = await getPermission();
  if (!permission.ok) {
    return permission;
  }
  if (permission.data.status !== "granted") {
    return permissionDenied(permission.data.status);
  }

  if (recorder?.isRecording) {
    return permission;
  }

  if (recorder) {
    const cleaned = await teardown();
    if (!cleaned.ok) {
      return cleaned;
    }
  }

  const session = await enableSession();
  if (!session.ok) {
    return session;
  }

  try {
    const next = new AudioModule.AudioRecorder(options);
    recorder = next;

    await next.prepareToRecordAsync(options);

    const status = next.getStatus();
    if (status.mediaServicesDidReset) {
      await next.prepareToRecordAsync(options);
      const retry = next.getStatus();
      if (retry.mediaServicesDidReset || !retry.canRecord) {
        return failAfterTeardown({
          code: "interrupted",
          message: "Media services were reset. The recorder must be prepared again.",
        });
      }
    } else if (!status.canRecord) {
      await next.prepareToRecordAsync(options);
      if (!next.getStatus().canRecord) {
        return failAfterTeardown({
          code: "unavailable",
          message: "The recorder is not ready to capture audio.",
        });
      }
    }

    next.record();

    if (!next.isRecording) {
      return failAfterTeardown({
        code: "unavailable",
        message: "Microphone recording did not start.",
      });
    }

    setActive(next);
    return permission;
  } catch (cause) {
    return failAfterTeardown(fromUnknown(cause));
  }
}

/** The file, even if letting go of the recorder failed. Null if there is none. */
async function stopLocked(): Promise<RecordResult<RecordedFile | null>> {
  const current = recorder;
  if (!current) {
    return ok(null);
  }

  let file: RecordedFile | null = null;
  try {
    const { uri, currentTime } = current;
    file = uri ? { uri, seconds: currentTime } : null;
  } catch (cause) {
    console.error("Reading the recording failed", cause);
  }
  const cleaned = await teardown();
  if (!cleaned.ok) {
    console.error("Stopping the recorder failed", cleaned.error);
  }
  return ok(file);
}

/** Starts capture only when mic permission is already granted. Never prompts. */
export function start(): Promise<RecordResult<MicrophonePermission>> {
  return enqueue(startLocked);
}

export function stop(): Promise<RecordResult<RecordedFile | null>> {
  return enqueue(stopLocked);
}

async function pauseLocked(): Promise<RecordResult<undefined>> {
  if (!recorder?.isRecording) {
    return ok(undefined);
  }
  try {
    recorder.pause();
    return ok(undefined);
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}

async function resumeLocked(): Promise<RecordResult<undefined>> {
  if (!recorder || recorder.isRecording) {
    return ok(undefined);
  }
  try {
    recorder.record();
    if (!recorder.isRecording) {
      return fail({
        code: "unavailable",
        message: "Microphone recording did not resume.",
      });
    }
    return ok(undefined);
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}

/** Pauses capture. The file keeps what was recorded so far. */
export function pause(): Promise<RecordResult<undefined>> {
  return enqueue(pauseLocked);
}

/** Resumes a paused capture into the same file. */
export function resume(): Promise<RecordResult<undefined>> {
  return enqueue(resumeLocked);
}

export function isRecording(): boolean {
  return recorder?.isRecording === true;
}

/** The system took the recorder down: it will not go on. */
export function isBroken(): boolean {
  return active?.getStatus().mediaServicesDidReset === true;
}

/** Current recorder for metering, or `null` when not capturing. */
export function getActiveRecorder(): AudioRecorder | null {
  return active;
}

/** Notifies when the active recorder changes. Returns the unsubscribe. */
export function subscribeActiveRecorder(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
