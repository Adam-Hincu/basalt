import {
  deleteFile,
  findFile,
  hasMinimumFreeDiskSpace,
  listFiles,
  MIN_FREE_DISK_BYTES,
  moveFile,
  readJson,
  writeJson,
} from "../files";
import type { SavedRecording } from "./types";

const RECORDINGS_DIR = "recordings";
const INDEX_NAME = "index.json";
const AUDIO_EXTENSION = ".m4a";
const AUTO_RECORDING_PREFIX = "recording";
const AUTO_RECORDING_PAD = 3;
const AUTO_RECORDING_PATTERN = /^recording-(\d+)$/i;

/** Minimum free disk space required before starting a recording. */
export const MIN_RECORDING_FREE_DISK_BYTES = MIN_FREE_DISK_BYTES;

/** Maximum microphone recording length (75 minutes). */
export const MAX_RECORDING_DURATION_MILLIS = 75 * 60 * 1000;

type RecordingIndexEntry = {
  name: string;
  durationMillis: number;
  createdAt: number;
};

type RecordingIndex = Record<string, RecordingIndexEntry>;

function readIndex(): RecordingIndex {
  const parsed = readJson<unknown>(
    { path: RECORDINGS_DIR, name: INDEX_NAME },
    {},
  );
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return {};
  }
  return parsed as RecordingIndex;
}

function writeIndex(index: RecordingIndex): void {
  writeJson({ path: RECORDINGS_DIR, name: INDEX_NAME }, index);
}

function recordingIdFromName(name: string): string {
  return name.replace(/\.m4a$/i, "");
}

function recordingNumberFromName(name: string): number | null {
  const match = AUTO_RECORDING_PATTERN.exec(recordingIdFromName(name).trim());
  if (!match) {
    return null;
  }
  return Number(match[1]);
}

function formatRecordingName(index: number): string {
  return `${AUTO_RECORDING_PREFIX}-${String(index).padStart(AUTO_RECORDING_PAD, "0")}`;
}

function nextRecordingStem(existingNames: readonly string[]): string {
  let max = 0;
  for (const name of existingNames) {
    const number = recordingNumberFromName(name);
    if (number != null) {
      max = Math.max(max, number);
    }
  }
  return formatRecordingName(max + 1);
}

function collectRecordingLabels(index: RecordingIndex): string[] {
  const labels: string[] = [];
  for (const [id, entry] of Object.entries(index)) {
    labels.push(id, entry.name);
  }
  for (const file of listFiles({
    path: RECORDINGS_DIR,
    extensions: [AUDIO_EXTENSION],
  })) {
    labels.push(recordingIdFromName(file.name));
  }
  return labels;
}

function allocateRecordingId(index: RecordingIndex, extraNames: readonly string[] = []): string {
  const existing = [...collectRecordingLabels(index), ...extraNames];
  const taken = new Set(
    existing.map((name) => recordingIdFromName(name).trim().toLowerCase()),
  );
  let id = nextRecordingStem(existing);
  while (
    taken.has(id.toLowerCase()) ||
    id in index ||
    findFile({
      path: RECORDINGS_DIR,
      name: `${id}${AUDIO_EXTENSION}`,
    }) != null
  ) {
    const number = recordingNumberFromName(id) ?? 0;
    id = formatRecordingName(number + 1);
  }
  return id;
}

function requireRecordingId(id: string): string {
  const trimmed = id.trim();
  if (!trimmed) {
    throw new Error("Recording id cannot be empty");
  }
  return trimmed;
}

function requireDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Recording name cannot be empty");
  }
  return trimmed;
}

function fallbackEntry(
  createdAt: number | null,
  name: string,
): RecordingIndexEntry {
  return {
    name,
    durationMillis: 0,
    createdAt: createdAt ?? Date.now(),
  };
}

function toSavedRecording(
  file: {
    uri: string;
    name: string;
    sizeBytes: number;
    createdAt: number | null;
  },
  id: string,
  entry: RecordingIndexEntry,
): SavedRecording {
  return {
    id,
    uri: file.uri,
    name: entry.name,
    durationMillis: Math.max(0, entry.durationMillis),
    sizeBytes: Math.max(0, file.sizeBytes),
    createdAt: entry.createdAt,
  };
}

async function migrateOrphans(
  index: RecordingIndex,
): Promise<{ index: RecordingIndex; changed: boolean }> {
  const next = { ...index };
  const claimed = [...collectRecordingLabels(next)];
  let changed = false;

  for (const orphan of listFiles({ extensions: [AUDIO_EXTENSION] })) {
    try {
      const id = allocateRecordingId(next, claimed);
      const moved = await moveFile(orphan.uri, {
        path: RECORDINGS_DIR,
        name: `${id}${AUDIO_EXTENSION}`,
      });
      claimed.push(id);
      next[id] = fallbackEntry(moved.createdAt, id);
      changed = true;
    } catch (error) {
      console.warn("[recordings] Failed to migrate orphan take", orphan.uri, error);
    }
  }

  return { index: next, changed };
}

export function hasEnoughRecordingDiskSpace(): boolean {
  return hasMinimumFreeDiskSpace();
}

/**
 * Lists saved microphone recordings, newest first.
 *
 * Moves leftover `.m4a` files from the document root into the library
 * so takes captured before this catalog existed still appear.
 * Also drops catalog entries whose files are gone.
 */
export async function listRecordings(): Promise<SavedRecording[]> {
  let index = readIndex();
  const migrated = await migrateOrphans(index);
  if (migrated.changed) {
    index = migrated.index;
    writeIndex(index);
  }

  const recordings: SavedRecording[] = [];
  let dirty = migrated.changed;
  const named = [
    ...Object.keys(index),
    ...Object.values(index).map((entry) => entry.name),
  ];
  const seenIds = new Set<string>();

  for (const file of listFiles({
    path: RECORDINGS_DIR,
    extensions: [AUDIO_EXTENSION],
  })) {
    const id = recordingIdFromName(file.name);
    seenIds.add(id);

    let entry = index[id];
    if (!entry) {
      const name = recordingNumberFromName(id) != null ? id : nextRecordingStem(named);
      named.push(id, name);
      entry = fallbackEntry(file.createdAt, name);
      index[id] = entry;
      dirty = true;
    }

    recordings.push(toSavedRecording(file, id, entry));
  }

  for (const id of Object.keys(index)) {
    if (!seenIds.has(id)) {
      delete index[id];
      dirty = true;
    }
  }

  if (dirty) {
    writeIndex(index);
  }

  recordings.sort((a, b) => b.createdAt - a.createdAt);
  return recordings;
}

/** Persists a finished take into the recordings library and returns its catalog entry. */
export async function persistRecording(input: {
  sourceUri: string;
  durationMillis: number;
  name?: string;
  createdAt?: number;
}): Promise<SavedRecording> {
  if (!input.sourceUri) {
    throw new Error("Recording source is missing");
  }

  const durationMillis = Number.isFinite(input.durationMillis)
    ? Math.max(0, input.durationMillis)
    : 0;

  const index = readIndex();
  const id = allocateRecordingId(index);
  const name = input.name?.trim() ? requireDisplayName(input.name) : id;
  const file = await moveFile(input.sourceUri, {
    path: RECORDINGS_DIR,
    name: `${id}${AUDIO_EXTENSION}`,
  });

  const entry: RecordingIndexEntry = {
    name,
    durationMillis,
    createdAt: input.createdAt ?? Date.now(),
  };

  index[id] = entry;
  writeIndex(index);

  return toSavedRecording(file, id, entry);
}

/** Deletes a saved recording file and removes it from the catalog. */
export function deleteRecording(id: string): void {
  const recordingId = requireRecordingId(id);
  const file = findFile({
    path: RECORDINGS_DIR,
    name: `${recordingId}${AUDIO_EXTENSION}`,
  });
  if (file != null) {
    deleteFile(file.uri);
  }

  const index = readIndex();
  if (!(recordingId in index)) {
    return;
  }

  delete index[recordingId];
  writeIndex(index);
}

/** Sets a custom display name for a saved recording. */
export function renameRecording(id: string, name: string): SavedRecording {
  const recordingId = requireRecordingId(id);
  const trimmed = requireDisplayName(name);

  const file = findFile({
    path: RECORDINGS_DIR,
    name: `${recordingId}${AUDIO_EXTENSION}`,
  });
  if (file == null) {
    throw new Error("Recording file is missing");
  }

  const index = readIndex();
  const entry = index[recordingId];
  if (!entry) {
    throw new Error("Recording is not in the catalog");
  }

  const next: RecordingIndexEntry = {
    ...entry,
    name: trimmed,
  };
  index[recordingId] = next;
  writeIndex(index);

  return toSavedRecording(file, recordingId, next);
}

export function nextRecordingName(
  recordings: readonly Pick<SavedRecording, "id" | "name">[],
): string {
  return nextRecordingStem(
    recordings.flatMap((recording) => [recording.id, recording.name]),
  );
}
