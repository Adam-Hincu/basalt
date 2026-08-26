import { File } from "expo-file-system";

import type { StoredFile } from "../files";
import {
    deleteFile,
    fileIdFromName,
    findFile,
    hasMinimumFreeDiskSpace,
    listFiles,
    MIN_FREE_DISK_BYTES,
    moveFile,
    readJson,
    resolveDirectory,
    writeJson,
} from "../files";
import {
    compareNoteSummaries,
    createNoteRecord,
    parseNoteRecord,
    toNoteRecord,
    toNoteSummary,
    type NoteRecord,
    type NoteSummary,
} from "./note-meta";
import { shouldAutoTrash, shouldPermanentlyDelete } from "./retention";
import type { SavedRecording } from "./types";

const RECORDINGS_DIR = "recordings";
const TRASH_DIR = "trash";
const CATALOG_DIRS = [RECORDINGS_DIR, TRASH_DIR] as const;
const LEGACY_INDEX_NAME = "index.json";
const AUDIO_EXTENSION = ".m4a";
const META_EXTENSION = ".json";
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

type NotePair = {
  id: string;
  audio: StoredFile | null;
  meta: StoredFile | null;
};

type NoteLocation = {
  pair: NotePair;
  path: string;
};

function audioFileName(id: string): string {
  return `${id}${AUDIO_EXTENSION}`;
}

function metaFileName(id: string): string {
  return `${id}${META_EXTENSION}`;
}

function stemFromFile(file: StoredFile): string {
  return fileIdFromName(file.name, file.extension);
}

function recordingNumberFromName(name: string): number | null {
  const match = AUTO_RECORDING_PATTERN.exec(name.trim());
  if (!match) {
    return null;
  }
  return Number(match[1]);
}

function formatRecordingId(index: number): string {
  return `${AUTO_RECORDING_PREFIX}-${String(index).padStart(AUTO_RECORDING_PAD, "0")}`;
}

function formatRecordingLabel(id: string): string {
  const number = recordingNumberFromName(id);
  if (number == null) {
    return id;
  }
  return `Recording-${String(number).padStart(AUTO_RECORDING_PAD, "0")}`;
}

function nextRecordingStem(existingIds: readonly string[]): string {
  let max = 0;
  for (const id of existingIds) {
    const number = recordingNumberFromName(id);
    if (number != null) {
      max = Math.max(max, number);
    }
  }
  return formatRecordingId(max + 1);
}

function findRecordingFile(
  id: string,
  extension: string,
  path: string,
): StoredFile | null {
  return findFile({
    path,
    name: `${id}${extension}`,
  });
}

function recordingTaken(id: string): boolean {
  return CATALOG_DIRS.some(
    (path) =>
      findRecordingFile(id, AUDIO_EXTENSION, path) != null ||
      findRecordingFile(id, META_EXTENSION, path) != null,
  );
}

function collectPairs(path: string): NotePair[] {
  const pairs = new Map<string, NotePair>();

  const take = (id: string): NotePair => {
    let pair = pairs.get(id);
    if (!pair) {
      pair = { id, audio: null, meta: null };
      pairs.set(id, pair);
    }
    return pair;
  };

  for (const file of listFiles({ path })) {
    if (file.name === LEGACY_INDEX_NAME) {
      continue;
    }

    const id = stemFromFile(file);
    if (!id) {
      continue;
    }

    if (file.extension === AUDIO_EXTENSION) {
      take(id).audio = file;
      continue;
    }

    if (file.extension === META_EXTENSION) {
      take(id).meta = file;
    }
  }

  return [...pairs.values()];
}

function allocateRecordingId(extraIds: readonly string[] = []): string {
  const existing = [
    ...CATALOG_DIRS.flatMap((path) => collectPairs(path).map((pair) => pair.id)),
    ...extraIds,
  ];
  const taken = new Set(existing.map((id) => id.trim().toLowerCase()));
  let id = nextRecordingStem(existing);
  while (taken.has(id.toLowerCase()) || recordingTaken(id)) {
    const number = recordingNumberFromName(id) ?? 0;
    id = formatRecordingId(number + 1);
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

function writeNoteFile(record: NoteRecord, path: string): void {
  writeJson({ path, name: metaFileName(record.id) }, record);
  summaryCache.delete(record.id);
}

function storedNote(
  record: NoteRecord,
  id: string,
  audioFile: string | null,
  extra?: Partial<NoteRecord>,
): NoteRecord {
  return {
    ...record,
    ...extra,
    id,
    audio: audioFile,
  };
}

function createdAtForPair(pair: NotePair, fallback: number): number {
  return pair.audio?.createdAt ?? pair.meta?.createdAt ?? fallback;
}

function linkedAudioName(pair: NotePair): string | null {
  return pair.audio ? audioFileName(pair.id) : null;
}

function toSavedRecording(summary: NoteSummary): SavedRecording {
  return {
    id: summary.id,
    uri: summary.audio ?? "",
    name: summary["recording-file-name"],
    durationMillis: summary.durationMillis,
    sizeBytes: summary.sizeBytes,
    createdAt: summary.createdAt,
  };
}

function hydrateSummary(
  pair: NotePair,
  record: NoteRecord,
  createdAt: number,
): NoteSummary {
  return toNoteSummary(record, {
    audioUri: pair.audio?.uri ?? null,
    createdAt,
    sizeBytes: pair.audio?.sizeBytes ?? 0,
  });
}

type SummaryCacheEntry = {
  stamp: number;
  summary: NoteSummary;
};

const summaryCache = new Map<string, SummaryCacheEntry>();
let catalogMigratePromise: Promise<void> | null = null;

/** Newest notes parsed first so home can paint before the full catalog is read. */
export const NOTES_LIST_PAGE_SIZE = 20;

function pairStamp(pair: NotePair): number {
  return Math.max(
    pair.meta?.modifiedAt ?? 0,
    pair.audio?.modifiedAt ?? 0,
    pair.audio?.sizeBytes ?? 0,
  );
}

async function ensureCatalogMigrated(): Promise<void> {
  if (!catalogMigratePromise) {
    catalogMigratePromise = (async () => {
      try {
        await migrateOrphans();
        migrateLegacyIndex();
      } catch (error) {
        catalogMigratePromise = null;
        throw error;
      }
    })();
  }

  return catalogMigratePromise;
}

function sortedPairs(path: string): NotePair[] {
  const pairs = collectPairs(path);
  pairs.sort(
    (left, right) => createdAtForPair(right, 0) - createdAtForPair(left, 0),
  );
  return pairs;
}

/** List path: cache hits skip `File.json()`, and sidecars are never rewritten. */
async function readPairSummary(pair: NotePair): Promise<NoteSummary | null> {
  const stamp = pairStamp(pair);
  const cached = summaryCache.get(pair.id);
  if (cached && cached.stamp === stamp) {
    return cached.summary;
  }

  try {
    let parsed: unknown = null;
    if (pair.meta) {
      try {
        parsed = await new File(pair.meta.uri).json();
      } catch {
        parsed = null;
      }
    }

    const createdAt = createdAtForPair(pair, Date.now());
    const { record } = parseNoteRecord(parsed, {
      id: pair.id,
      audioFileName: linkedAudioName(pair),
      recordingFileName: formatRecordingLabel(pair.id),
      createdAt,
    });
    const summary = hydrateSummary(pair, record, createdAt);
    summaryCache.set(pair.id, { stamp, summary });
    return summary;
  } catch (error) {
    console.warn("[recordings] Failed to read note", pair.id, error);
    return null;
  }
}

async function summariesForPairs(
  pairs: readonly NotePair[],
): Promise<NoteSummary[]> {
  return (
    await Promise.all(pairs.map(readPairSummary))
  ).filter((note): note is NoteSummary => note != null);
}

function migrateLegacyIndex(): void {
  const indexFile = findFile({
    path: RECORDINGS_DIR,
    name: LEGACY_INDEX_NAME,
  });
  if (indexFile == null) {
    return;
  }

  const index = readJson<RecordingIndex>(
    { path: RECORDINGS_DIR, name: LEGACY_INDEX_NAME },
    {},
  );

  for (const [id, entry] of Object.entries(index)) {
    if (!id.trim() || findRecordingFile(id, META_EXTENSION, RECORDINGS_DIR) != null) {
      continue;
    }

    const audio = findRecordingFile(id, AUDIO_EXTENSION, RECORDINGS_DIR);
    writeNoteFile(
      createNoteRecord({
        id,
        createdAt: entry.createdAt,
        recordingFileName: entry.name?.trim() || formatRecordingLabel(id),
        audioFileName: audio ? audioFileName(id) : null,
        durationMillis: entry.durationMillis,
      }),
      RECORDINGS_DIR,
    );
  }

  deleteFile(indexFile.uri);
}

async function migrateOrphans(): Promise<void> {
  const claimed = collectPairs(RECORDINGS_DIR).map((pair) => pair.id);

  for (const orphan of listFiles({ extensions: [AUDIO_EXTENSION] })) {
    try {
      const id = allocateRecordingId(claimed);
      const moved = await moveFile(orphan.uri, {
        path: RECORDINGS_DIR,
        name: audioFileName(id),
      });
      claimed.push(id);
      writeNoteFile(
        createNoteRecord({
          id,
          createdAt: moved.createdAt ?? Date.now(),
          recordingFileName: formatRecordingLabel(id),
          audioFileName: audioFileName(id),
        }),
        RECORDINGS_DIR,
      );
    } catch (error) {
      console.warn("[recordings] Failed to migrate orphan take", orphan.uri, error);
    }
  }
}

export function hasEnoughRecordingDiskSpace(): boolean {
  return hasMinimumFreeDiskSpace();
}

export type NoteRetentionResult = {
  trashedIds: string[];
  deletedIds: string[];
};

const OPEN_TOUCH_DEBOUNCE_MS = 5000;

let retentionInFlight: Promise<NoteRetentionResult> | null = null;
let startupRetention: Promise<void> | null = null;

type PairRecord = {
  pair: NotePair;
  record: NoteRecord;
  createdAt: number;
};

async function readPairRecord(
  pair: NotePair,
  path: string,
): Promise<PairRecord | null> {
  try {
    let parsed: unknown = null;
    if (pair.meta) {
      try {
        parsed = await new File(pair.meta.uri).json();
      } catch {
        parsed = null;
      }
    }

    const createdAt = createdAtForPair(pair, Date.now());
    const { record, repaired } = parseNoteRecord(parsed, {
      id: pair.id,
      audioFileName: linkedAudioName(pair),
      recordingFileName: formatRecordingLabel(pair.id),
      createdAt,
    });
    const stamped = stampTrashTime(record, path, pair, createdAt);
    if (repaired || stamped.repaired) {
      writeNoteFile(
        storedNote(stamped.record, pair.id, linkedAudioName(pair)),
        path,
      );
    }
    return { pair, record: stamped.record, createdAt };
  } catch (error) {
    console.warn("[recordings] Failed to read note for retention", pair.id, error);
    return null;
  }
}

function resolvedTrashedAt(entry: PairRecord): number {
  return (
    entry.record.trashedAt ??
    entry.pair.meta?.modifiedAt ??
    entry.pair.audio?.modifiedAt ??
    entry.createdAt
  );
}

async function cancelGenerationsForNotes(
  ids: readonly string[],
): Promise<void> {
  if (ids.length === 0) {
    return;
  }

  try {
    const { cancelGenerationForNote } = await import(
      "@/api/gemini/generate-with-media"
    );
    await Promise.all(ids.map((id) => cancelGenerationForNote(id)));
  } catch (error) {
    console.warn(
      "[recordings] Failed to cancel generation for retained notes",
      error,
    );
  }
}

async function sweepNoteRetention(now: number): Promise<NoteRetentionResult> {
  const trashedIds: string[] = [];
  const deletedIds: string[] = [];

  const libraryEntries = (
    await Promise.all(
      collectPairs(RECORDINGS_DIR).map((pair) =>
        readPairRecord(pair, RECORDINGS_DIR),
      ),
    )
  ).filter((entry): entry is PairRecord => entry != null);

  for (const entry of libraryEntries) {
    if (
      !shouldAutoTrash({
        pinned: entry.record.pinned,
        markdown: entry.record.markdown,
        hasAudio: entry.pair.audio != null,
        lastOpenedAt: entry.record.lastOpenedAt,
        createdAt: entry.createdAt,
        now,
      })
    ) {
      continue;
    }

    try {
      await moveRecordingToTrash(entry.pair.id);
      trashedIds.push(entry.pair.id);
    } catch (error) {
      console.warn("[recordings] Failed to auto-trash note", entry.pair.id, error);
    }
  }

  const trashEntries = (
    await Promise.all(
      collectPairs(TRASH_DIR).map((pair) => readPairRecord(pair, TRASH_DIR)),
    )
  ).filter((entry): entry is PairRecord => entry != null);

  for (const entry of trashEntries) {
    const trashedAt = resolvedTrashedAt(entry);
    if (!shouldPermanentlyDelete({ trashedAt, now })) {
      continue;
    }

    try {
      deleteRecording(entry.pair.id);
      deletedIds.push(entry.pair.id);
    } catch (error) {
      console.warn(
        "[recordings] Failed to permanently delete note",
        entry.pair.id,
        error,
      );
    }
  }

  await cancelGenerationsForNotes([...trashedIds, ...deletedIds]);
  return { trashedIds, deletedIds };
}

/** Moves expired library notes to trash and permanently deletes expired trash. */
export async function enforceNoteRetention(
  now = Date.now(),
): Promise<NoteRetentionResult> {
  if (retentionInFlight) {
    return retentionInFlight;
  }

  const run = (async () => {
    await ensureCatalogMigrated();
    return sweepNoteRetention(now);
  })();

  retentionInFlight = run;
  try {
    return await run;
  } finally {
    if (retentionInFlight === run) {
      retentionInFlight = null;
    }
  }
}

async function ensureStartupRetention(): Promise<void> {
  if (!startupRetention) {
    startupRetention = enforceNoteRetention()
      .then(() => undefined)
      .catch((error) => {
        console.warn("[recordings] Startup retention failed", error);
        startupRetention = null;
      });
  }
  await startupRetention;
}

async function listNotesIn(path: string): Promise<NoteSummary[]> {
  await ensureCatalogMigrated();
  await ensureStartupRetention();
  const pairs = sortedPairs(path);
  const notes = await summariesForPairs(pairs);
  notes.sort(compareNoteSummaries);
  return notes;
}

async function listNotesPageIn(
  path: string,
  limit: number,
): Promise<{
  notes: NoteSummary[];
  total: number;
}> {
  await ensureCatalogMigrated();
  await ensureStartupRetention();
  const pairs = sortedPairs(path);
  const notes = await summariesForPairs(pairs.slice(0, Math.max(0, limit)));
  notes.sort(compareNoteSummaries);
  return { notes, total: pairs.length };
}

/**
 * Lists saved notes, newest first.
 *
 * Enumerates `recordings/` once (Expo `Directory.list()`), then reads only
 * the JSON sidecars with `File.json()`. Audio bytes are never loaded.
 * Unchanged sidecars reuse an in-memory summary so home refresh does not
 * re-parse markdown. Migrations run once per session.
 */
export async function listNotes(): Promise<NoteSummary[]> {
  return listNotesIn(RECORDINGS_DIR);
}

/**
 * Newest `limit` notes only, so the home list can paint before every sidecar
 * is parsed. `total` is the on-disk count.
 */
export async function listNotesPage(limit: number): Promise<{
  notes: NoteSummary[];
  total: number;
}> {
  return listNotesPageIn(RECORDINGS_DIR, limit);
}

/** Lists notes in trash, newest first. Same catalog read path as `listNotes`. */
export async function listTrashNotes(): Promise<NoteSummary[]> {
  return listNotesIn(TRASH_DIR);
}

/** Newest `limit` trash notes only — same first-page path as home. */
export async function listTrashNotesPage(limit: number): Promise<{
  notes: NoteSummary[];
  total: number;
}> {
  return listNotesPageIn(TRASH_DIR, limit);
}

/** Lists saved microphone recordings, newest first. */
export async function listRecordings(): Promise<SavedRecording[]> {
  const notes = await listNotes();
  return notes.map(toSavedRecording);
}

function resolveNoteLocation(id: string | undefined): NoteLocation | undefined {
  if (!id?.trim()) {
    return undefined;
  }

  const recordingId = requireRecordingId(id);
  for (const path of CATALOG_DIRS) {
    const audio = findRecordingFile(recordingId, AUDIO_EXTENSION, path);
    const meta = findRecordingFile(recordingId, META_EXTENSION, path);
    if (audio == null && meta == null) {
      continue;
    }

    return { pair: { id: recordingId, audio, meta }, path };
  }

  return undefined;
}

function materializeNote(
  parsed: unknown,
  location: NoteLocation,
  writeRepairs: boolean,
): NoteRecord {
  const { pair, path } = location;
  const createdAt = createdAtForPair(pair, Date.now());
  const { record, repaired } = parseNoteRecord(parsed, {
    id: pair.id,
    audioFileName: linkedAudioName(pair),
    recordingFileName: formatRecordingLabel(pair.id),
    createdAt,
  });
  const stamped = stampTrashTime(record, path, pair, createdAt);
  const needsWrite = repaired || stamped.repaired || !pair.meta;
  if (writeRepairs && needsWrite) {
    writeNoteFile(stamped.record, path);
  }
  summaryCache.set(pair.id, {
    stamp: pairStamp(pair),
    summary: hydrateSummary(pair, stamped.record, createdAt),
  });
  return toNoteRecord(stamped.record, pair.audio?.uri ?? null);
}

function stampTrashTime(
  record: NoteRecord,
  path: string,
  pair: NotePair,
  createdAt: number,
): { record: NoteRecord; repaired: boolean } {
  if (path !== TRASH_DIR || record.trashedAt != null) {
    return { record, repaired: false };
  }

  return {
    record: {
      ...record,
      trashedAt:
        pair.meta?.modifiedAt ?? pair.audio?.modifiedAt ?? createdAt,
    },
    repaired: true,
  };
}

/** In-memory list row, if this sidecar was already parsed for the home catalog. */
export function getCachedNoteSummary(
  id: string | undefined,
): NoteSummary | undefined {
  if (!id?.trim()) {
    return undefined;
  }

  return summaryCache.get(id.trim())?.summary;
}

/**
 * Opens one note by id. Looks up `{id}.json` / `{id}.m4a` directly instead
 * of scanning the library — library first, then trash.
 */
export function loadNote(id: string | undefined): NoteRecord | undefined {
  const location = resolveNoteLocation(id);
  if (!location) {
    return undefined;
  }

  let parsed: unknown = null;
  if (location.pair.meta) {
    parsed = readJson<unknown>(
      { path: location.path, name: metaFileName(location.pair.id) },
      null,
    );
  }

  return materializeNote(parsed, location, true);
}

function recordingFileUri(
  id: string,
  extension: string,
  path: string,
): string | null {
  const file = new File(resolveDirectory(path), `${id}${extension}`);
  return file.exists ? file.uri : null;
}

/**
 * Same lookup as `loadNote`, but reads the sidecar with `File.json()`.
 * Call only after the note screen has appeared — the JSON includes markdown.
 */
export async function loadNoteAsync(
  id: string | undefined,
): Promise<NoteRecord | undefined> {
  if (!id?.trim()) {
    return undefined;
  }

  const recordingId = requireRecordingId(id);
  let metaUri: string | null = null;
  let audioUri: string | null = null;
  for (const path of CATALOG_DIRS) {
    metaUri = recordingFileUri(recordingId, META_EXTENSION, path);
    audioUri = recordingFileUri(recordingId, AUDIO_EXTENSION, path);
    if (metaUri != null || audioUri != null) {
      break;
    }
  }
  if (metaUri == null && audioUri == null) {
    return undefined;
  }

  let parsed: unknown = null;
  if (metaUri) {
    try {
      parsed = await new File(metaUri).json();
    } catch {
      parsed = null;
    }
  }

  const { record } = parseNoteRecord(parsed, {
    id: recordingId,
    audioFileName: audioUri ? audioFileName(recordingId) : null,
    recordingFileName: formatRecordingLabel(recordingId),
    createdAt: Date.now(),
  });

  return toNoteRecord(record, audioUri);
}

/** Resolves a playable audio file from the library or trash. */
export function findNoteAudioFile(name: string): StoredFile | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return null;
  }

  for (const path of CATALOG_DIRS) {
    const file = findFile({ path, name: trimmed });
    if (file) {
      return file;
    }
  }

  return null;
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

  const id = allocateRecordingId();
  const file = await moveFile(input.sourceUri, {
    path: RECORDINGS_DIR,
    name: audioFileName(id),
  });
  const createdAt = input.createdAt ?? file.createdAt ?? Date.now();
  const record = createNoteRecord({
    id,
    createdAt,
    recordingFileName: input.name?.trim()
      ? requireDisplayName(input.name)
      : formatRecordingLabel(id),
    audioFileName: audioFileName(id),
    durationMillis: input.durationMillis,
  });
  writeNoteFile(record, RECORDINGS_DIR);

  return toSavedRecording(
    toNoteSummary(record, {
      audioUri: file.uri,
      createdAt,
      sizeBytes: file.sizeBytes,
    }),
  );
}

/** Updates title, markdown, or emoji without touching the linked audio file. */
export function updateNote(
  id: string,
  patch: Partial<Pick<NoteRecord, "title" | "markdown" | "emoji" | "pinned">>,
): NoteRecord {
  const location = resolveNoteLocation(id);
  const current = location ? loadNote(id) : undefined;
  if (!location || !current) {
    throw new Error("Note is missing");
  }

  const recordingId = location.pair.id;
  const audio = findRecordingFile(
    recordingId,
    AUDIO_EXTENSION,
    location.path,
  );
  const onDisk = storedNote(
    current,
    recordingId,
    audio ? audioFileName(recordingId) : null,
    patch,
  );
  writeNoteFile(onDisk, location.path);
  return toNoteRecord(onDisk, audio?.uri ?? null);
}

/** Marks a note as opened. Does not reset the trash countdown. */
export function touchNoteOpened(id: string): void {
  const location = resolveNoteLocation(id);
  const current = location ? loadNote(id) : undefined;
  if (!location || !current) {
    return;
  }

  const now = Date.now();
  if (
    current.lastOpenedAt != null &&
    now - current.lastOpenedAt < OPEN_TOUCH_DEBOUNCE_MS
  ) {
    return;
  }

  try {
    writeNoteFile(
      storedNote(
        current,
        location.pair.id,
        linkedAudioName(location.pair),
        { lastOpenedAt: now },
      ),
      location.path,
    );
  } catch (error) {
    console.warn("[recordings] Failed to record note open", id, error);
  }
}

/** Moves a library note into trash without deleting its files. */
export async function moveRecordingToTrash(id: string): Promise<void> {
  const recordingId = requireRecordingId(id);
  const location = resolveNoteLocation(recordingId);
  if (!location || location.path !== RECORDINGS_DIR) {
    throw new Error("Note is missing");
  }

  const current = loadNote(recordingId);
  if (current) {
    writeNoteFile(
      storedNote(
        current,
        recordingId,
        linkedAudioName(location.pair),
        { trashedAt: Date.now() },
      ),
      RECORDINGS_DIR,
    );
  }

  const audio = findRecordingFile(recordingId, AUDIO_EXTENSION, RECORDINGS_DIR);
  const meta = findRecordingFile(recordingId, META_EXTENSION, RECORDINGS_DIR);
  if (audio == null && meta == null) {
    throw new Error("Note is missing");
  }

  if (audio != null) {
    await moveFile(audio.uri, {
      path: TRASH_DIR,
      name: audioFileName(recordingId),
      overwrite: true,
    });
  }
  if (meta != null) {
    await moveFile(meta.uri, {
      path: TRASH_DIR,
      name: metaFileName(recordingId),
      overwrite: true,
    });
  }
  summaryCache.delete(recordingId);
}

/** Moves a trashed note back into the library without deleting its files. */
export async function restoreRecordingFromTrash(id: string): Promise<void> {
  const recordingId = requireRecordingId(id);
  const location = resolveNoteLocation(recordingId);
  if (!location || location.path !== TRASH_DIR) {
    throw new Error("Note is missing");
  }

  const current = loadNote(recordingId);
  if (current) {
    writeNoteFile(
      storedNote(
        current,
        recordingId,
        linkedAudioName(location.pair),
        { trashedAt: null, lastOpenedAt: Date.now() },
      ),
      TRASH_DIR,
    );
  }

  const audio = findRecordingFile(recordingId, AUDIO_EXTENSION, TRASH_DIR);
  const meta = findRecordingFile(recordingId, META_EXTENSION, TRASH_DIR);
  if (audio == null && meta == null) {
    throw new Error("Note is missing");
  }

  if (audio != null) {
    await moveFile(audio.uri, {
      path: RECORDINGS_DIR,
      name: audioFileName(recordingId),
      overwrite: true,
    });
  }
  if (meta != null) {
    await moveFile(meta.uri, {
      path: RECORDINGS_DIR,
      name: metaFileName(recordingId),
      overwrite: true,
    });
  }
  summaryCache.delete(recordingId);
}

/** Permanently deletes a note and its sidecar from the library or trash. */
export function deleteRecording(id: string): void {
  const recordingId = requireRecordingId(id);

  for (const path of CATALOG_DIRS) {
    const audio = findRecordingFile(recordingId, AUDIO_EXTENSION, path);
    const meta = findRecordingFile(recordingId, META_EXTENSION, path);

    if (audio != null) {
      deleteFile(audio.uri);
    }
    if (meta != null) {
      deleteFile(meta.uri);
    }
  }

  summaryCache.delete(recordingId);
}

/** Sets a custom display name for a saved recording. */
export function renameRecording(id: string, name: string): SavedRecording {
  const recordingId = requireRecordingId(id);
  const trimmed = requireDisplayName(name);
  const location = resolveNoteLocation(recordingId);
  const current = location ? loadNote(recordingId) : undefined;
  if (!location || !current) {
    throw new Error("Recording is not in the catalog");
  }

  const audio = findRecordingFile(
    recordingId,
    AUDIO_EXTENSION,
    location.path,
  );
  const onDisk = storedNote(
    current,
    recordingId,
    audio ? audioFileName(recordingId) : null,
    { "recording-file-name": trimmed },
  );
  writeNoteFile(onDisk, location.path);

  return toSavedRecording(
    toNoteSummary(onDisk, {
      audioUri: audio?.uri ?? null,
      createdAt: audio?.createdAt ?? Date.now(),
      sizeBytes: audio?.sizeBytes ?? 0,
    }),
  );
}

export function nextRecordingName(
  recordings: readonly Pick<SavedRecording, "id" | "name">[],
): string {
  return formatRecordingLabel(
    nextRecordingStem(recordings.flatMap((recording) => [recording.id, recording.name])),
  );
}
