import { File } from "expo-file-system";

import { notes, type Note } from "@/api/notes";
import {
  discard,
  finish,
  RECORDING_FILE_NAME,
  RECORDING_MIME_TYPE,
  type RecordError,
} from "@/api/record";
import i18n from "@/i18n";

/** Recordings shorter than this are treated as accidental and dropped. */
export const MIN_RECORDING_MS = 1000;

export type SaveOutcome =
  | { ok: true; note: Note }
  | { ok: false; reason: "empty" | "short" }
  | { ok: false; reason: "error"; error: RecordError | Error };

const savedListeners = new Set<(note: Note) => void>();

/** Called whenever a recording becomes a draft, from the app or the Live Activity. */
export function onRecordingSaved(listener: (note: Note) => void) {
  savedListeners.add(listener);
  return () => {
    savedListeners.delete(listener);
  };
}

/** "Morning Recording", "Evening Recording"… */
export function defaultRecordingTitle(date: Date): string {
  const hour = date.getHours();
  const part =
    hour >= 5 && hour < 12
      ? "morning"
      : hour >= 12 && hour < 17
        ? "afternoon"
        : hour >= 17 && hour < 22
          ? "evening"
          : "night";
  return i18n.t(`compose.defaultTitle.${part}`);
}

let saving: Promise<SaveOutcome> | null = null;

/** Stops the recorder and files the audio as a new draft. */
export function finishAndSave(): Promise<SaveOutcome> {
  if (saving) return saving;
  saving = (async (): Promise<SaveOutcome> => {
    const finished = await finish();
    if (!finished.ok) return { ok: false, reason: "error", error: finished.error };
    if (!finished.data) return { ok: false, reason: "empty" };
    const { uri, durationMs, startedAt } = finished.data;
    if (durationMs < MIN_RECORDING_MS) {
      try {
        new File(uri).delete();
      } catch {
        // Best effort.
      }
      return { ok: false, reason: "short" };
    }
    try {
      const note = notes.createDraft({
        sourceUri: uri,
        durationMs,
        mimeType: RECORDING_MIME_TYPE,
        fileName: RECORDING_FILE_NAME,
        title: defaultRecordingTitle(startedAt),
        createdAt: startedAt,
      });
      for (const listener of [...savedListeners]) listener(note);
      return { ok: true, note };
    } catch (cause) {
      return { ok: false, reason: "error", error: cause instanceof Error ? cause : new Error(String(cause)) };
    }
  })().finally(() => {
    saving = null;
  });
  return saving;
}

/** Stops the recorder and deletes what was captured. */
export async function discardRecording() {
  await discard();
}
