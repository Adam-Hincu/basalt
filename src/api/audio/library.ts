import {
  catalogIds,
  catalogNoteFromMeta,
  getCatalogNote,
  upsertCatalogNote,
} from "./note-catalog";
import { collectBundles, noteFileTaken, writeMeta } from "./note-files";
import {
  toNoteSummary,
  type NoteMeta,
  type NoteSummary,
} from "./note-meta";
import {
  CATALOG_DIRS,
  formatRecordingId,
  nextRecordingStem,
  recordingNumberFromName,
  type NoteDirectory,
} from "./note-paths";
import type { SavedRecording } from "./types";

export function requireRecordingId(id: string): string {
  const trimmed = id.trim();
  if (!trimmed) {
    throw new Error("Recording id cannot be empty");
  }
  return trimmed;
}

export function requireDisplayName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("Recording name cannot be empty");
  }
  return trimmed;
}

export function toSavedRecording(summary: NoteSummary): SavedRecording {
  return {
    id: summary.id,
    uri: summary.audio ?? "",
    name: summary["recording-file-name"],
    durationMillis: summary.durationMillis,
    sizeBytes: summary.sizeBytes,
    createdAt: summary.createdAt,
  };
}

export function catalogLink(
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

export function persistMeta(
  path: NoteDirectory,
  meta: NoteMeta,
  linked: { createdAt: number; sizeBytes: number },
): void {
  writeMeta(path, meta);
  upsertCatalogNote(path, catalogNoteFromMeta(meta, linked));
}

/** Next unused `recording-00N` stem across library, trash, and in-flight ids. */
export function allocateRecordingId(extraIds: readonly string[] = []): string {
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
