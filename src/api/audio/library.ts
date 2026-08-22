import { Directory, File, Paths } from "expo-file-system";

import type { SavedRecording } from "./types";

const LIBRARY_DIR = "recordings";
const INDEX_FILE = "index.json";
const AUDIO_EXTENSION = ".m4a";
const DEFAULT_UNTITLED = "Recording";

type RecordingIndexEntry = {
  name: string;
  durationMillis: number;
  createdAt: number;
};

type RecordingIndex = Record<string, RecordingIndexEntry>;

function libraryDirectory(): Directory {
  const dir = new Directory(Paths.document, LIBRARY_DIR);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function indexFile(dir: Directory): File {
  return new File(dir, INDEX_FILE);
}

function readIndex(dir: Directory): RecordingIndex {
  const file = indexFile(dir);
  if (!file.exists) {
    return {};
  }

  try {
    const parsed: unknown = JSON.parse(file.textSync());
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as RecordingIndex;
  } catch {
    return {};
  }
}

function writeIndex(dir: Directory, index: RecordingIndex): void {
  const file = indexFile(dir);
  if (!file.exists) {
    file.create();
  }
  file.write(JSON.stringify(index));
}

function newRecordingId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isAudioFile(item: Directory | File): item is File {
  if (!(item instanceof File)) {
    return false;
  }

  const extension = item.extension.toLowerCase();
  return (
    extension === AUDIO_EXTENSION ||
    extension === "m4a" ||
    item.name.toLowerCase().endsWith(AUDIO_EXTENSION)
  );
}

function recordingIdFromFile(file: File): string {
  return file.name.replace(/\.m4a$/i, "");
}

function fallbackMeta(file: File, name: string): RecordingIndexEntry {
  const createdAt = file.creationTime ?? file.modificationTime ?? Date.now();
  return {
    name,
    durationMillis: 0,
    createdAt,
  };
}

async function migrateOrphans(
  dir: Directory,
  index: RecordingIndex,
  untitled: string,
): Promise<{ index: RecordingIndex; changed: boolean }> {
  const next = { ...index };
  const existingNames = Object.values(next).map((entry) => entry.name);
  let changed = false;

  for (const item of Paths.document.list()) {
    if (!isAudioFile(item)) {
      continue;
    }

    const id = newRecordingId();
    const dest = new File(dir, `${id}${AUDIO_EXTENSION}`);
    await item.move(dest);

    const name = nextRecordingName(
      existingNames.map((value) => ({ name: value })),
      untitled,
    );
    existingNames.push(name);
    next[id] = fallbackMeta(dest, name);
    changed = true;
  }

  return { index: next, changed };
}

function toSavedRecording(
  file: File,
  id: string,
  entry: RecordingIndexEntry,
): SavedRecording {
  return {
    id,
    uri: file.uri,
    name: entry.name,
    durationMillis: entry.durationMillis,
    createdAt: entry.createdAt,
  };
}

/**
 * Lists saved microphone recordings, newest first.
 *
 * Moves leftover `.m4a` files from the document root into the library
 * so takes captured before this catalog existed still appear.
 */
export async function listRecordings(
  untitled: string = DEFAULT_UNTITLED,
): Promise<SavedRecording[]> {
  const dir = libraryDirectory();
  let index = readIndex(dir);
  const migrated = await migrateOrphans(dir, index, untitled);
  if (migrated.changed) {
    index = migrated.index;
    writeIndex(dir, index);
  }

  const recordings: SavedRecording[] = [];
  let dirty = false;
  const named = Object.values(index).map((entry) => entry.name);

  for (const item of dir.list()) {
    if (!isAudioFile(item)) {
      continue;
    }

    const id = recordingIdFromFile(item);
    let entry = index[id];
    if (!entry) {
      const name = nextRecordingName(
        named.map((value) => ({ name: value })),
        untitled,
      );
      named.push(name);
      entry = fallbackMeta(item, name);
      index[id] = entry;
      dirty = true;
    }

    recordings.push(toSavedRecording(item, id, entry));
  }

  if (dirty) {
    writeIndex(dir, index);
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
  const dir = libraryDirectory();
  const source = new File(input.sourceUri);
  if (!source.exists) {
    throw new Error("Recording file is missing");
  }

  const id = newRecordingId();
  const dest = new File(dir, `${id}${AUDIO_EXTENSION}`);
  await source.move(dest);

  const createdAt = input.createdAt ?? Date.now();
  const entry: RecordingIndexEntry = {
    name: input.name,
    durationMillis: input.durationMillis,
    createdAt,
  };

  const index = readIndex(dir);
  index[id] = entry;
  writeIndex(dir, index);

  return toSavedRecording(dest, id, entry);
}

export function nextRecordingName(
  recordings: readonly Pick<SavedRecording, "name">[],
  untitled: string = DEFAULT_UNTITLED,
): string {
  const escaped = untitled.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped} (\\d+)$`);
  let max = 0;

  for (const recording of recordings) {
    const match = pattern.exec(recording.name);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }

  return `${untitled} ${max + 1}`;
}
