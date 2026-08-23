import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";
import { PermissionStatus } from "expo-audio";
import { AppState } from "react-native";

import type { RecordingPermissionStatus } from "./types";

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

  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: true,
    allowsBackgroundRecording: true,
    shouldPlayInBackground: true,
    interruptionMode: "duckOthers",
  });
}

/** Release the mic category after a take so playback does not fight recording. */
export async function configureAudioForPlayback(): Promise<void> {
  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: false,
    allowsBackgroundRecording: false,
    shouldPlayInBackground: false,
    interruptionMode: "mixWithOthers",
  });
}
