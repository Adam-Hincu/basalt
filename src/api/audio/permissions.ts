import {
  getRecordingPermissionsAsync,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
} from "expo-audio";
import { PermissionStatus } from "expo-audio";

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

export async function configureAudioForRecording(): Promise<void> {
  await setAudioModeAsync({
    playsInSilentMode: true,
    allowsRecording: true,
    allowsBackgroundRecording: true,
    shouldPlayInBackground: true,
  });
}
