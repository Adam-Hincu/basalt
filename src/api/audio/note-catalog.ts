import { readJson, writeJson } from "../files";
import {
  compareNoteOrder,
  serializeNoteMeta,
  toNoteRecord,
  toNoteSummary,
  type NoteMeta,
  type NoteRecord,
  type NoteSummary,
} from "./note-meta";
import {
  collectBundles,
  createdAtForBundle,
  linkedAudioName,
  parseBundleMeta,
  playableAudioUri,
  readMeta,
  writeMeta,
  type NoteBundle,
} from "./note-files";
import {
  CATALOG_DIRS,
  CATALOG_NAME,
  TRASH_DIR,
  type NoteDirectory,
} from "./note-paths";

const CATALOG_VERSION = 1;

/** Compact list row stored in `catalog.json`. `audio` is a filename, not a URI. */
export type CatalogNote = {
  id: string;
  emoji: string;
  title: string | null;
  date: string;
  "recording-file-name": string;
  audio: string | null;
  durationMillis: number;
  pinned: boolean;
  createdAt: number;
  sizeBytes: number;
  hasMarkdown: boolean;
  lastOpenedAt: number | null;
  trashedAt: number | null;
};

type CatalogFile = {
  version: number;
  notes: CatalogNote[];
};

const memory = new Map<NoteDirectory, CatalogNote[]>();

function catalogLocation(path: NoteDirectory) {
  return { path, name: CATALOG_NAME };
}

function isCatalogNote(value: unknown): value is CatalogNote {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const raw = value as Record<string, unknown>;
  return typeof raw.id === "string" && raw.id.trim().length > 0;
}

function parseCatalogFile(value: unknown): CatalogNote[] | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const raw = value as Record<string, unknown>;
  if (raw.version !== CATALOG_VERSION || !Array.isArray(raw.notes)) {
    return null;
  }

  const notes = raw.notes.filter(isCatalogNote);
  if (notes.length !== raw.notes.length) {
    return null;
  }

  return notes;
}

function idsMatch(
  notes: readonly CatalogNote[],
  bundles: readonly NoteBundle[],
): boolean {
  const catalogIds = new Set(notes.map((note) => note.id));
  const diskIds = new Set(
    bundles
      .filter((bundle) => bundle.meta != null || bundle.audio != null)
      .map((bundle) => bundle.id),
  );
  if (catalogIds.size !== diskIds.size) {
    return false;
  }

  for (const id of diskIds) {
    if (!catalogIds.has(id)) {
      return false;
    }
  }

  return true;
}

export function catalogNoteFromMeta(
  meta: NoteMeta,
  linked: { createdAt: number; sizeBytes: number },
): CatalogNote {
  const stored = serializeNoteMeta(meta);
  return {
    id: stored.id,
    emoji: stored.emoji,
    title: stored.title,
    date: stored.date,
    "recording-file-name": stored["recording-file-name"],
    audio: stored.audio,
    durationMillis: stored.durationMillis,
    pinned: stored.pinned,
    createdAt: linked.createdAt,
    sizeBytes: linked.sizeBytes,
    hasMarkdown: stored.hasMarkdown,
    lastOpenedAt: stored.lastOpenedAt,
    trashedAt: stored.trashedAt,
  };
}

export function hydrateCatalogSummary(
  note: CatalogNote,
  path: NoteDirectory,
): NoteSummary {
  return toNoteSummary(
    {
      id: note.id,
      emoji: note.emoji,
      title: note.title,
      date: note.date,
      "recording-file-name": note["recording-file-name"],
      audio: note.audio,
      durationMillis: note.durationMillis,
      pinned: note.pinned,
      lastOpenedAt: note.lastOpenedAt,
      trashedAt: note.trashedAt,
      hasMarkdown: note.hasMarkdown,
    },
    {
      audioUri: playableAudioUri(note.audio, path),
      createdAt: note.createdAt,
      sizeBytes: note.sizeBytes,
    },
  );
}

export function hydrateCatalogNote(
  note: CatalogNote,
  path: NoteDirectory,
  markdown: string | null,
): NoteRecord {
  return toNoteRecord(
    {
      id: note.id,
      emoji: note.emoji,
      title: note.title,
      date: note.date,
      "recording-file-name": note["recording-file-name"],
      audio: note.audio,
      durationMillis: note.durationMillis,
      pinned: note.pinned,
      lastOpenedAt: note.lastOpenedAt,
      trashedAt: note.trashedAt,
      hasMarkdown: note.hasMarkdown,
    },
    {
      audioUri: playableAudioUri(note.audio, path),
      markdown,
    },
  );
}

function sortCatalog(notes: CatalogNote[]): CatalogNote[] {
  return [...notes].sort(compareNoteOrder);
}

function writeCatalogFile(path: NoteDirectory, notes: CatalogNote[]): void {
  const sorted = sortCatalog(notes);
  writeJson(catalogLocation(path), {
    version: CATALOG_VERSION,
    notes: sorted,
  } satisfies CatalogFile);
  memory.set(path, sorted);
}

function rebuildCatalog(path: NoteDirectory): CatalogNote[] {
  const notes: CatalogNote[] = [];

  for (const bundle of collectBundles(path)) {
    if (bundle.meta == null && bundle.audio == null) {
      continue;
    }

    const createdAt = createdAtForBundle(bundle, Date.now());
    const parsed = bundle.meta ? readMeta(path, bundle.id) : null;
    const { meta, repaired } = parseBundleMeta(parsed, bundle, path, createdAt);
    const needsTrashStamp = path === TRASH_DIR && meta.trashedAt == null;
    const stamped = needsTrashStamp
      ? {
          ...meta,
          trashedAt:
            bundle.meta?.modifiedAt ?? bundle.audio?.modifiedAt ?? createdAt,
        }
      : meta;

    if (repaired || needsTrashStamp) {
      writeMeta(path, stamped);
    }

    notes.push(
      catalogNoteFromMeta(stamped, {
        createdAt,
        sizeBytes: bundle.audio?.sizeBytes ?? 0,
      }),
    );
  }

  writeCatalogFile(path, notes);
  return memory.get(path) ?? notes;
}

function readCatalogFile(path: NoteDirectory): CatalogNote[] | null {
  return parseCatalogFile(readJson<unknown>(catalogLocation(path), null));
}

/** In-memory catalog for this directory, if it has been loaded or written. */
export function peekCatalog(path: NoteDirectory): CatalogNote[] | undefined {
  return memory.get(path);
}

export function peekCatalogNote(
  id: string,
): { path: NoteDirectory; note: CatalogNote } | undefined {
  for (const path of CATALOG_DIRS) {
    const notes = memory.get(path);
    const note = notes?.find((entry) => entry.id === id);
    if (note) {
      return { path, note };
    }
  }

  return undefined;
}

export function getCatalogNote(
  path: NoteDirectory,
  id: string,
): CatalogNote | undefined {
  return (memory.get(path) ?? readCatalogFile(path) ?? []).find(
    (note) => note.id === id,
  );
}

export function catalogIds(path: NoteDirectory): string[] {
  return (memory.get(path) ?? readCatalogFile(path) ?? []).map((note) => note.id);
}

/**
 * Returns catalog rows for listing. Rebuilds from small `{id}.json` files
 * when the catalog is missing or out of date. Never reads `{id}.md`.
 */
export function loadCatalog(path: NoteDirectory): CatalogNote[] {
  const bundles = collectBundles(path);
  const cached = memory.get(path);
  if (cached && idsMatch(cached, bundles)) {
    return cached;
  }

  const disk = readCatalogFile(path);
  if (disk && idsMatch(disk, bundles)) {
    const sorted = sortCatalog(disk);
    memory.set(path, sorted);
    return sorted;
  }

  return rebuildCatalog(path);
}

export function upsertCatalogNote(
  path: NoteDirectory,
  note: CatalogNote,
): void {
  const current = memory.get(path) ?? readCatalogFile(path) ?? [];
  const next = current.filter((entry) => entry.id !== note.id);
  next.push(note);
  writeCatalogFile(path, next);
}

export function removeCatalogNote(path: NoteDirectory, id: string): void {
  const current = memory.get(path) ?? readCatalogFile(path) ?? [];
  writeCatalogFile(
    path,
    current.filter((entry) => entry.id !== id),
  );
}

export function listCatalogSummaries(path: NoteDirectory): NoteSummary[] {
  return loadCatalog(path).map((note) => hydrateCatalogSummary(note, path));
}
