import { exists, readAudio, readJson, readText } from "./disk";
import {
  audioPath,
  contentPath,
  indexPath,
  metaPath,
  recordPath,
} from "./paths";
import type {
  LibraryIndex,
  LibraryIndexItem,
  LibraryItem,
  LibraryOrigin,
  RecordMeta,
} from "./types";

export function listNotes(): readonly LibraryIndexItem[] {
  return readJson<LibraryIndex>(indexPath("notes"))?.items ?? [];
}

export function listDrafts(): readonly LibraryIndexItem[] {
  return readJson<LibraryIndex>(indexPath("drafts"))?.items ?? [];
}

export function listTrash(): readonly LibraryIndexItem[] {
  return readJson<LibraryIndex>(indexPath("trash"))?.items ?? [];
}

export function getItem(id: string): LibraryItem | null {
  return loadRecord("notes", id) ?? loadRecord("drafts", id);
}

function loadRecord(shelf: LibraryOrigin, id: string): LibraryItem | null {
  const directory = recordPath(shelf, id);
  const meta = readJson<RecordMeta>(metaPath(directory));
  if (!meta) return null;

  const audio = readAudio(audioPath(directory, meta.audio));
  if (!audio) return null;

  const body = contentPath(directory);

  return {
    id: meta.id,
    shelf,
    title: meta.title,
    createdAt: meta.createdAt,
    updatedAt: meta.updatedAt,
    pinned: Boolean(meta.pinned),
    markdown: exists(body) ? (readText(body) ?? "") : null,
    audio,
  };
}
