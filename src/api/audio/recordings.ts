import {
  deleteFile,
  findFile,
  hasMinimumFreeDiskSpace,
  listFiles,
  MIN_FREE_DISK_BYTES,
  moveFile,
  nextNumberedName,
  readJson,
  writeJson,
} from "../files";
import type { SavedRecording } from "./types";

const RECORDINGS_DIR = "recordings";
const INDEX_NAME = "index.json";
const AUDIO_EXTENSION = ".m4a";
const DEFAULT_UNTITLED = "Recording";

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

function newRecordingId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function recordingIdFromName(name: string): string {
  return name.replace(/\.m4a$/i, "");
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
  untitled: string,
): Promise<{ index: RecordingIndex; changed: boolean }> {
  const next = { ...index };
  const existingNames = Object.values(next).map((entry) => entry.name);
  let changed = false;

  for (const orphan of listFiles({ extensions: [AUDIO_EXTENSION] })) {
    try {
      const id = newRecordingId();
      const moved = await moveFile(orphan.uri, {
        path: RECORDINGS_DIR,
        name: `${id}${AUDIO_EXTENSION}`,
        overwrite: true,
      });
      const name = nextNumberedName(existingNames, untitled);
      existingNames.push(name);
      next[id] = fallbackEntry(moved.createdAt, name);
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
export async function listRecordings(
  untitled: string = DEFAULT_UNTITLED,
): Promise<SavedRecording[]> {
  const label = untitled.trim() || DEFAULT_UNTITLED;
  let index = readIndex();
  const migrated = await migrateOrphans(index, label);
  if (migrated.changed) {
    index = migrated.index;
    writeIndex(index);
  }

  const recordings: SavedRecording[] = [];
  let dirty = migrated.changed;
  const named = Object.values(index).map((entry) => entry.name);
  const seenIds = new Set<string>();

  for (const file of listFiles({
    path: RECORDINGS_DIR,
    extensions: [AUDIO_EXTENSION],
  })) {
    const id = recordingIdFromName(file.name);
    seenIds.add(id);

    let entry = index[id];
    if (!entry) {
      const name = nextNumberedName(named, label);
      named.push(name);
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
  name: string;
  createdAt?: number;
}): Promise<SavedRecording> {
  if (!input.sourceUri) {
    throw new Error("Recording source is missing");
  }

  const name = requireDisplayName(input.name);
  const durationMillis = Number.isFinite(input.durationMillis)
    ? Math.max(0, input.durationMillis)
    : 0;

  const id = newRecordingId();
  const file = await moveFile(input.sourceUri, {
    path: RECORDINGS_DIR,
    name: `${id}${AUDIO_EXTENSION}`,
    overwrite: true,
  });

  const entry: RecordingIndexEntry = {
    name,
    durationMillis,
    createdAt: input.createdAt ?? Date.now(),
  };

  const index = readIndex();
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
  recordings: readonly Pick<SavedRecording, "name">[],
  untitled: string = DEFAULT_UNTITLED,
): string {
  return nextNumberedName(
    recordings.map((recording) => recording.name),
    untitled.trim() || DEFAULT_UNTITLED,
  );
}
