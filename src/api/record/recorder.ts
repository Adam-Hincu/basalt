import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  type AudioRecorder,
} from "expo-audio";

import { fail, fromUnknown, ok, permissionDenied } from "./error";
import { getPermission } from "./permission";
import type { MicrophonePermission, RecordError, RecordResult } from "./types";

let recorder: AudioRecorder | null = null;
let queue: Promise<unknown> = Promise.resolve();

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
      allowsBackgroundRecording: false,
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
    const next = new AudioModule.AudioRecorder(RecordingPresets.HIGH_QUALITY);
    recorder = next;

    await next.prepareToRecordAsync(RecordingPresets.HIGH_QUALITY);

    const status = next.getStatus();
    if (status.mediaServicesDidReset) {
      await next.prepareToRecordAsync(RecordingPresets.HIGH_QUALITY);
      const retry = next.getStatus();
      if (retry.mediaServicesDidReset || !retry.canRecord) {
        return failAfterTeardown({
          code: "interrupted",
          message: "Media services were reset. The recorder must be prepared again.",
        });
      }
    } else if (!status.canRecord) {
      await next.prepareToRecordAsync(RecordingPresets.HIGH_QUALITY);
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

    return permission;
  } catch (cause) {
    return failAfterTeardown(fromUnknown(cause));
  }
}

async function stopLocked(): Promise<RecordResult<undefined>> {
  if (!recorder) {
    return ok(undefined);
  }

  return teardown();
}

/** Starts capture only when mic permission is already granted. Never prompts. */
export function start(): Promise<RecordResult<MicrophonePermission>> {
  return enqueue(startLocked);
}

export function stop(): Promise<RecordResult<undefined>> {
  return enqueue(stopLocked);
}

export function isRecording(): boolean {
  return recorder?.isRecording === true;
}
