import type { StoredFile } from "../files";
import {
    findFile,
    hasMinimumFreeDiskSpace,
    listFiles,
    MIN_FREE_DISK_BYTES,
    moveFile,
} from "../files";
import {
    catalogIds,
    catalogNoteFromMeta,
    getCatalogNote,
    hydrateCatalogNote,
    hydrateCatalogSummary,
    listCatalogSummaries,
    loadCatalog,
    peekCatalog,
    peekCatalogNote,
    removeCatalogNote,
    upsertCatalogNote,
} from "./note-catalog";
import { notifyNoteCatalogChanged } from "./note-catalog-events";
import {
    collectBundles,
    createdAtForBundle,
    deleteNoteBundle,
    findNoteFile,
    linkedAudioName,
    markdownExists,
    moveNoteBundle,
    noteFileTaken,
    playableAudioUri,
    readMarkdown,
    readMarkdownAsync,
    readMeta,
    readMetaAsync,
    resolveNoteLocation,
    resolveNoteMetaLocation,
    writeMarkdown,
    writeMeta,
} from "./note-files";
import {
    compareNoteSummaries,
    createNoteMeta,
    parseNoteMeta,
    toNoteRecord,
    toNoteSummary,
    type NoteMeta,
    type NoteRecord,
    type NoteSummary,
} from "./note-meta";
import {
    AUDIO_EXTENSION,
    audioFileName,
    CATALOG_DIRS,
    META_EXTENSION,
    formatRecordingId,
    formatRecordingLabel,
    nextRecordingStem,
    RECORDINGS_DIR,
    recordingNumberFromName,
    TRASH_DIR,
    type NoteDirectory,
} from "./note-paths";
import { shouldAutoTrash, shouldPermanentlyDelete } from "./retention";
import type { SavedRecording } from "./types";

/** Minimum free disk space required before starting a recording. */
export const MIN_RECORDING_FREE_DISK_BYTES = MIN_FREE_DISK_BYTES;

/** Maximum microphone recording length (75 minutes). */
export const MAX_RECORDING_DURATION_MILLIS = 75 * 60 * 1000;

/** Newest notes parsed first so home can paint before the full catalog is read. */
export const NOTES_LIST_PAGE_SIZE = 20;

const OPEN_TOUCH_DEBOUNCE_MS = 5000;
const AUDIO_EXTENSIONS = [AUDIO_EXTENSION] as const;

export type NoteRetentionResult = {
  trashedIds: string[];
  deletedIds: string[];
};

let libraryReadyPromise: Promise<void> | null = null;
let retentionInFlight: Promise<NoteRetentionResult> | null = null;
let startupRetention: Promise<void> | null = null;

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

function audioFileNameFromParsed(parsed: unknown, id: string): string | null {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return audioFileName(id);
  }

  const audio = (parsed as Record<string, unknown>).audio;
  if (audio === null) {
    return null;
  }

  return audioFileName(id);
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

function catalogLink(
  path: NoteDirectory,
  id: string,
  fallback: { createdAt: number; sizeBytes: number },
): { createdAt: number; sizeBytes: number } {
  const existing = getCatalogNote(path, id);
  return {
    createdAt: existing?.createdAt ?? fallback.createdAt,
    sizeBytes: fallback.sizeBytes || existing?.sizeBytes || 0,
  };
}

function persistMeta(
  path: NoteDirectory,
  meta: NoteMeta,
  linked: { createdAt: number; sizeBytes: number },
): void {
  writeMeta(path, meta);
  upsertCatalogNote(path, catalogNoteFromMeta(meta, linked));
}

function allocateRecordingId(extraIds: readonly string[] = []): string {
  const existing = [
    ...CATALOG_DIRS.flatMap((path) => [
      ...catalogIds(path),
      ...collectBundles(path).map((bundle) => bundle.id),
    ]),
    ...extraIds,
  ];
  const taken = new Set(existing.map((id) => id.trim().toLowerCase()));
  let id = nextRecordingStem(existing);
  while (taken.has(id.toLowerCase()) || noteFileTaken(id)) {
    const number = recordingNumberFromName(id) ?? 0;
    id = formatRecordingId(number + 1);
  }
  return id;
}

async function migrateOrphans(): Promise<void> {
  const claimed = [
    ...collectBundles(RECORDINGS_DIR).map((bundle) => bundle.id),
    ...collectBundles(TRASH_DIR).map((bundle) => bundle.id),
  ];

  for (const orphan of listFiles({ extensions: AUDIO_EXTENSIONS })) {
    try {
      const id = allocateRecordingId(claimed);
      const moved = await moveFile(orphan.uri, {
        path: RECORDINGS_DIR,
        name: audioFileName(id),
      });
      claimed.push(id);
      const createdAt = moved.createdAt ?? Date.now();
      persistMeta(
        RECORDINGS_DIR,
        createNoteMeta({
          id,
          createdAt,
          recordingFileName: formatRecordingLabel(id),
          audioFileName: audioFileName(id),
        }),
        { createdAt, sizeBytes: moved.sizeBytes },
      );
    } catch (error) {
      console.warn("[recordings] Failed to migrate orphan take", orphan.uri, error);
    }
  }
}

async function ensureLibraryReady(): Promise<void> {
  if (!libraryReadyPromise) {
    libraryReadyPromise = (async () => {
      try {
        await migrateOrphans();
      } catch (error) {
        libraryReadyPromise = null;
        throw error;
      }
    })();
  }

  return libraryReadyPromise;
}

function scheduleRetention(): void {
  if (startupRetention) {
    return;
  }

  startupRetention = enforceNoteRetention()
    .then((result) => {
      if (result.trashedIds.length > 0 || result.deletedIds.length > 0) {
        notifyNoteCatalogChanged();
      }
    })
    .catch((error) => {
      console.warn("[recordings] Startup retention failed", error);
      startupRetention = null;
    });
}

/** Same fallback as before: sidecar stamp, then file mtime, then createdAt. */
function resolvedTrashedAt(entry: {
  id: string;
  trashedAt: number | null;
  createdAt: number;
}): number {
  if (entry.trashedAt != null) {
    return entry.trashedAt;
  }

  const meta = findNoteFile(entry.id, META_EXTENSION, TRASH_DIR);
  const audio = findNoteFile(entry.id, AUDIO_EXTENSION, TRASH_DIR);
  return meta?.modifiedAt ?? audio?.modifiedAt ?? entry.createdAt;
}

function parseStoredMeta(
  parsed: unknown,
  location: { id: string; path: NoteDirectory },
): NoteMeta {
  const { meta } = parseNoteMeta(parsed, {
    id: location.id,
    audioFileName: audioFileNameFromParsed(parsed, location.id),
    recordingFileName: formatRecordingLabel(location.id),
    createdAt: Date.now(),
    hasMarkdownFile: markdownExists(location.path, location.id),
  });
  return meta;
}

function presentedNote(
  meta: NoteMeta,
  path: NoteDirectory,
  markdown: string | null,
): NoteRecord {
  return toNoteRecord(meta, {
    audioUri: playableAudioUri(meta.audio, path),
    markdown,
  });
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

  for (const entry of loadCatalog(RECORDINGS_DIR)) {
    if (
      !shouldAutoTrash({
        pinned: entry.pinned,
        hasMarkdown: entry.hasMarkdown || markdownExists(RECORDINGS_DIR, entry.id),
        hasAudio: entry.audio != null,
        lastOpenedAt: entry.lastOpenedAt,
        createdAt: entry.createdAt,
        now,
      })
    ) {
      continue;
    }

    try {
      await moveRecordingToTrash(entry.id);
      trashedIds.push(entry.id);
    } catch (error) {
      console.warn("[recordings] Failed to auto-trash note", entry.id, error);
    }
  }

  for (const entry of loadCatalog(TRASH_DIR)) {
    const trashedAt = resolvedTrashedAt(entry);
    if (!shouldPermanentlyDelete({ trashedAt, now })) {
      continue;
    }

    try {
      deleteRecording(entry.id);
      deletedIds.push(entry.id);
    } catch (error) {
      console.warn(
        "[recordings] Failed to permanently delete note",
        entry.id,
        error,
      );
    }
  }

  await cancelGenerationsForNotes([...trashedIds, ...deletedIds]);
  return { trashedIds, deletedIds };
}

async function listNotesIn(path: NoteDirectory): Promise<NoteSummary[]> {
  await ensureLibraryReady();
  scheduleRetention();
  const notes = listCatalogSummaries(path);
  notes.sort(compareNoteSummaries);
  return notes;
}

async function listNotesPageIn(
  path: NoteDirectory,
  limit: number,
): Promise<{
  notes: NoteSummary[];
  total: number;
}> {
  const notes = await listNotesIn(path);
  return {
    notes: notes.slice(0, Math.max(0, limit)),
    total: notes.length,
  };
}

/** Lists saved notes, newest first. Reads `catalog.json` — never `{id}.md`. */
export async function listNotes(): Promise<NoteSummary[]> {
  return listNotesIn(RECORDINGS_DIR);
}

/**
 * Newest `limit` notes only. With a catalog this is an in-memory slice
 * after one JSON read.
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

/** In-memory list row, if this catalog has already been loaded. */
export function getCachedNoteSummary(
  id: string | undefined,
): NoteSummary | undefined {
  if (!id?.trim()) {
    return undefined;
  }

  const hit = peekCatalogNote(id.trim());
  if (!hit) {
    return undefined;
  }

  return hydrateCatalogSummary(hit.note, hit.path);
}

/** In-memory note chrome (no markdown body), if the catalog is warm. */
export function peekNote(id: string | undefined): NoteRecord | undefined {
  if (!id?.trim()) {
    return undefined;
  }

  const hit = peekCatalogNote(id.trim());
  if (!hit) {
    return undefined;
  }

  return hydrateCatalogNote(hit.note, hit.path, null);
}

/**
 * Opens note meta by id from `{id}.json` only — does not read `{id}.md`
 * or touch the `.m4a`.
 */
export function loadNoteMeta(id: string | undefined): NoteRecord | undefined {
  const location = resolveNoteMetaLocation(id);
  if (!location) {
    return undefined;
  }

  const parsed = readMeta(location.path, location.id);
  const meta = parseStoredMeta(parsed, location);
  return presentedNote(meta, location.path, null);
}

/**
 * Opens one note by id, including the markdown body when `{id}.md` exists.
 */
export function loadNote(id: string | undefined): NoteRecord | undefined {
  const location = resolveNoteMetaLocation(id);
  if (!location) {
    return undefined;
  }

  const parsed = readMeta(location.path, location.id);
  const meta = parseStoredMeta(parsed, location);
  const markdown = meta.hasMarkdown
    ? readMarkdown(location.path, location.id)
    : null;
  return presentedNote(
    { ...meta, hasMarkdown: Boolean(markdown?.trim()) },
    location.path,
    markdown,
  );
}

/** Async meta read for the note screen chrome. Does not load `{id}.md`. */
export async function loadNoteShellAsync(
  id: string | undefined,
): Promise<NoteRecord | undefined> {
  const location = resolveNoteMetaLocation(id);
  if (!location) {
    return undefined;
  }

  const parsed = await readMetaAsync(location.path, location.id);
  const meta = parseStoredMeta(parsed, location);
  return presentedNote(meta, location.path, null);
}

/** Async `{id}.md` read. Returns `null` when the body is missing. */
export async function loadNoteMarkdownAsync(
  id: string | undefined,
): Promise<string | null> {
  const location = resolveNoteMetaLocation(id);
  if (!location) {
    return null;
  }

  return readMarkdownAsync(location.path, location.id);
}

/**
 * Opens one note by id from `{id}.json` plus `{id}.md` when present.
 * The `.m4a` is not opened, stated, or loaded.
 */
export async function loadNoteAsync(
  id: string | undefined,
): Promise<NoteRecord | undefined> {
  const shell = await loadNoteShellAsync(id);
  if (!shell?.hasMarkdown) {
    return shell;
  }

  const markdown = await loadNoteMarkdownAsync(id);
  return {
    ...shell,
    markdown,
    hasMarkdown: Boolean(markdown?.trim()),
  };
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

export function hasEnoughRecordingDiskSpace(): boolean {
  return hasMinimumFreeDiskSpace();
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
  const meta = createNoteMeta({
    id,
    createdAt,
    recordingFileName: input.name?.trim()
      ? requireDisplayName(input.name)
      : formatRecordingLabel(id),
    audioFileName: audioFileName(id),
    durationMillis: input.durationMillis,
  });
  persistMeta(RECORDINGS_DIR, meta, {
    createdAt,
    sizeBytes: file.sizeBytes,
  });

  return toSavedRecording(
    toNoteSummary(meta, {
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
  if (!location) {
    throw new Error("Note is missing");
  }

  const current = loadNoteMeta(id);
  if (!current) {
    throw new Error("Note is missing");
  }

  const recordingId = location.bundle.id;
  const audioName = linkedAudioName(location.bundle);
  let hasMarkdown = current.hasMarkdown;
  let markdown = patch.markdown;

  if (patch.markdown !== undefined) {
    hasMarkdown = writeMarkdown(location.path, recordingId, patch.markdown);
    markdown = hasMarkdown ? patch.markdown : null;
  }

  const meta: NoteMeta = {
    id: recordingId,
    emoji: patch.emoji ?? current.emoji,
    title: patch.title !== undefined ? patch.title : current.title,
    date: current.date,
    "recording-file-name": current["recording-file-name"],
    audio: audioName,
    durationMillis: current.durationMillis,
    pinned: patch.pinned !== undefined ? patch.pinned : current.pinned,
    lastOpenedAt: current.lastOpenedAt,
    trashedAt: current.trashedAt,
    hasMarkdown,
  };

  persistMeta(
    location.path,
    meta,
    catalogLink(location.path, recordingId, {
      createdAt: createdAtForBundle(location.bundle, Date.now()),
      sizeBytes: location.bundle.audio?.sizeBytes ?? 0,
    }),
  );

  return presentedNote(meta, location.path, markdown ?? null);
}

/** Marks a note as opened. Does not reset the trash countdown. */
export function touchNoteOpened(id: string): void {
  const location = resolveNoteMetaLocation(id);
  if (!location) {
    return;
  }

  const parsed = readMeta(location.path, location.id);
  if (!parsed) {
    return;
  }

  const meta = parseStoredMeta(parsed, location);
  const now = Date.now();
  if (
    meta.lastOpenedAt != null &&
    now - meta.lastOpenedAt < OPEN_TOUCH_DEBOUNCE_MS
  ) {
    return;
  }

  try {
    persistMeta(
      location.path,
      { ...meta, lastOpenedAt: now },
      catalogLink(location.path, location.id, {
        createdAt: now,
        sizeBytes: 0,
      }),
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

  const current = loadNoteMeta(recordingId);
  const trashedAt = Date.now();
  const link = catalogLink(RECORDINGS_DIR, recordingId, {
    createdAt: createdAtForBundle(location.bundle, Date.now()),
    sizeBytes: location.bundle.audio?.sizeBytes ?? 0,
  });

  if (current) {
    persistMeta(
      RECORDINGS_DIR,
      { ...current, audio: linkedAudioName(location.bundle), trashedAt },
      link,
    );
  }

  if (location.bundle.audio == null && location.bundle.meta == null) {
    throw new Error("Note is missing");
  }

  await moveNoteBundle(recordingId, RECORDINGS_DIR, TRASH_DIR);
  const entry = peekCatalog(RECORDINGS_DIR)?.find((note) => note.id === recordingId);
  removeCatalogNote(RECORDINGS_DIR, recordingId);
  if (entry) {
    upsertCatalogNote(TRASH_DIR, { ...entry, trashedAt: entry.trashedAt ?? trashedAt });
  }
}

/** Moves a trashed note back into the library without deleting its files. */
export async function restoreRecordingFromTrash(id: string): Promise<void> {
  const recordingId = requireRecordingId(id);
  const location = resolveNoteLocation(recordingId);
  if (!location || location.path !== TRASH_DIR) {
    throw new Error("Note is missing");
  }

  const current = loadNoteMeta(recordingId);
  const link = catalogLink(TRASH_DIR, recordingId, {
    createdAt: createdAtForBundle(location.bundle, Date.now()),
    sizeBytes: location.bundle.audio?.sizeBytes ?? 0,
  });
  const restored = current
    ? {
        ...current,
        audio: linkedAudioName(location.bundle),
        trashedAt: null,
        lastOpenedAt: Date.now(),
      }
    : null;

  if (restored) {
    persistMeta(TRASH_DIR, restored, link);
  }

  if (location.bundle.audio == null && location.bundle.meta == null) {
    throw new Error("Note is missing");
  }

  await moveNoteBundle(recordingId, TRASH_DIR, RECORDINGS_DIR);
  const entry = peekCatalog(TRASH_DIR)?.find((note) => note.id === recordingId);
  removeCatalogNote(TRASH_DIR, recordingId);
  if (entry) {
    upsertCatalogNote(RECORDINGS_DIR, entry);
  }
}

/** Permanently deletes a note and its files from the library or trash. */
export function deleteRecording(id: string): void {
  const recordingId = requireRecordingId(id);

  for (const path of CATALOG_DIRS) {
    deleteNoteBundle(recordingId, path);
    removeCatalogNote(path, recordingId);
  }
}

/** Sets a custom display name for a saved recording. */
export function renameRecording(id: string, name: string): SavedRecording {
  const recordingId = requireRecordingId(id);
  const trimmed = requireDisplayName(name);
  const location = resolveNoteLocation(recordingId);
  const current = location ? loadNoteMeta(recordingId) : undefined;
  if (!location || !current) {
    throw new Error("Recording is not in the catalog");
  }

  const meta: NoteMeta = {
    ...current,
    id: recordingId,
    audio: linkedAudioName(location.bundle),
    "recording-file-name": trimmed,
  };
  const link = catalogLink(location.path, recordingId, {
    createdAt: createdAtForBundle(location.bundle, Date.now()),
    sizeBytes: location.bundle.audio?.sizeBytes ?? 0,
  });
  persistMeta(location.path, meta, link);

  return toSavedRecording(
    toNoteSummary(meta, {
      audioUri: location.bundle.audio?.uri ?? playableAudioUri(meta.audio, location.path),
      createdAt: link.createdAt,
      sizeBytes: link.sizeBytes,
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

/** Moves expired library notes to trash and permanently deletes expired trash. */
export async function enforceNoteRetention(
  now = Date.now(),
): Promise<NoteRetentionResult> {
  if (retentionInFlight) {
    return retentionInFlight;
  }

  const run = (async () => {
    await ensureLibraryReady();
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
