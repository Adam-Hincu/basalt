import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";
import { PermissionStatus } from "expo-audio";
import { AppState } from "react-native";

import type { RecordingPermissionStatus } from "./types";

/** True when a post-stop playback reset was skipped while inactive/background. */
let pendingPlaybackMode = false;
let playbackModeFlushSubscribed = false;

function toPermissionStatus(status: PermissionStatus): RecordingPermissionStatus {
  switch (status) {
    case PermissionStatus.GRANTED:
      return "granted";
    case PermissionStatus.DENIED:
      return "denied";
    default:
      return "undetermined";
  }
}

/** Resolves once the app is active, or rejects after `timeoutMs`. */
export function waitForActiveAppState(timeoutMs = 3000): Promise<void> {
  if (AppState.currentState === "active") {
    return Promise.resolve();
  }

  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      subscription.remove();
      reject(new Error("Timed out waiting for app to become active"));
    }, timeoutMs);

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        clearTimeout(timeoutId);
        subscription.remove();
        resolve();
      }
    });
  });
}

function ensurePlaybackModeFlushOnActive(): void {
  if (playbackModeFlushSubscribed) {
    return;
  }

  playbackModeFlushSubscribed = true;
  AppState.addEventListener("change", (state) => {
    if (state !== "active" || !pendingPlaybackMode) {
      return;
    }

    void configureAudioForPlayback().catch((error) => {
      console.warn("[recording] Failed to flush deferred playback audio mode", error);
    });
  });
}

export async function getMicrophonePermission(): Promise<RecordingPermissionStatus> {
  const { status } = await getRecordingPermissionsAsync();
  return toPermissionStatus(status);
}

export async function requestMicrophonePermission(): Promise<boolean> {
  const { granted } = await requestRecordingPermissionsAsync();
  return granted;
}

/**
 * Recording sessions must be mixable (`duckOthers`) so iOS can activate them
 * after background transitions / Live Activity stops. `doNotMix` surfaces as
 * OSStatus 560557684 (`CannotInterruptOthers`) when re-activated off-screen.
 */
export async function configureAudioForRecording(): Promise<void> {
  if (AppState.currentState !== "active") {
    throw new Error("Audio session can only be configured while the app is active");
  }

  pendingPlaybackMode = false;

  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: true,
    allowsBackgroundRecording: true,
    shouldPlayInBackground: true,
    interruptionMode: "duckOthers",
  });
}

/**
 * Release the mic category after a take so playback does not fight recording.
 *
 * Retargeting the session while inactive (typical Live Activity stop) throws
 * OSStatus 560557684 (`CannotInterruptOthers`). Defer until the app is active;
 * playback already re-applies this mode before play.
 */
export async function configureAudioForPlayback(): Promise<void> {
  ensurePlaybackModeFlushOnActive();

  if (AppState.currentState !== "active") {
    pendingPlaybackMode = true;
    return;
  }

  pendingPlaybackMode = false;

  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
    allowsBackgroundRecording: false,
    shouldPlayInBackground: false,
    interruptionMode: "mixWithOthers",
  });
}
