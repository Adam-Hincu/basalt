import {
  getRecordingPermissionsAsync,
  PermissionStatus,
  requestRecordingPermissionsAsync,
} from "expo-audio";

import { fail, fromUnknown, ok } from "./error";
import type { MicrophonePermission, RecordResult } from "./types";

function toPermission(status: string): MicrophonePermission {
  if (status === PermissionStatus.GRANTED) {
    return { granted: true, status: "granted" };
  }

  if (status === PermissionStatus.DENIED) {
    return { granted: false, status: "denied" };
  }

  return { granted: false, status: "undetermined" };
}

/** Reads mic permission. Never shows the system prompt. */
export async function getPermission(): Promise<RecordResult<MicrophonePermission>> {
  try {
    const { status } = await getRecordingPermissionsAsync();
    return ok(toPermission(status));
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}

/** Shows the system prompt when status is undetermined. Call this from a UI button. */
export async function requestPermission(): Promise<RecordResult<MicrophonePermission>> {
  try {
    const { status } = await requestRecordingPermissionsAsync();
    return ok(toPermission(status));
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}
