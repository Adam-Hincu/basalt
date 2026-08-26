import { File } from "expo-file-system";

import type { StoredFile } from "../files";
import {
  deleteFile,
  deleteTextFile,
  fileIdFromName,
  findFile,
  listFiles,
  moveFile,
  readJson,
  readJsonAsync,
  readText,
  readTextAsync,
  resolveDirectory,
  textFileExists,
  writeJson,
  writeText,
} from "../files";
import {
  parseNoteMeta,
  serializeNoteMeta,
  type NoteMeta,
} from "./note-meta";
import {
  AUDIO_EXTENSION,
  audioFileName,
  CATALOG_DIRS,
  CATALOG_NAME,
  formatRecordingLabel,
  MARKDOWN_EXTENSION,
  markdownFileName,
  META_EXTENSION,
  metaFileName,
  type NoteDirectory,
} from "./note-paths";

export type NoteBundle = {
  id: string;
  audio: StoredFile | null;
  meta: StoredFile | null;
  markdown: StoredFile | null;
};

export type NoteLocation = {
  bundle: NoteBundle;
  path: NoteDirectory;
};

function fileLocation(path: string, name: string) {
  return { path, name };
}

export function findNoteFile(
  id: string,
  extension: string,
  path: string,
): StoredFile | null {
  return findFile({
    path,
    name: `${id}${extension}`,
  });
}

export function noteFileTaken(id: string): boolean {
  return CATALOG_DIRS.some(
    (path) =>
      findNoteFile(id, AUDIO_EXTENSION, path) != null ||
      findNoteFile(id, META_EXTENSION, path) != null ||
      findNoteFile(id, MARKDOWN_EXTENSION, path) != null,
  );
}

export function collectBundles(path: string): NoteBundle[] {
  const bundles = new Map<string, NoteBundle>();

  const take = (id: string): NoteBundle => {
    let bundle = bundles.get(id);
    if (!bundle) {
      bundle = { id, audio: null, meta: null, markdown: null };
      bundles.set(id, bundle);
    }
    return bundle;
  };

  for (const file of listFiles({ path })) {
    if (file.name === CATALOG_NAME) {
      continue;
    }

    const id = fileIdFromName(file.name, file.extension);
    if (!id) {
      continue;
    }

    if (file.extension === AUDIO_EXTENSION) {
      take(id).audio = file;
      continue;
    }
    if (file.extension === META_EXTENSION) {
      take(id).meta = file;
      continue;
    }
    if (file.extension === MARKDOWN_EXTENSION) {
      take(id).markdown = file;
    }
  }

  return [...bundles.values()];
}

export function createdAtForBundle(
  bundle: NoteBundle,
  fallback: number,
): number {
  return bundle.audio?.createdAt ?? bundle.meta?.createdAt ?? fallback;
}

export function linkedAudioName(bundle: NoteBundle): string | null {
  return bundle.audio ? audioFileName(bundle.id) : null;
}

export function markdownLocation(path: string, id: string) {
  return fileLocation(path, markdownFileName(id));
}

export function metaLocation(path: string, id: string) {
  return fileLocation(path, metaFileName(id));
}

export function markdownExists(path: string, id: string): boolean {
  return textFileExists(markdownLocation(path, id));
}

/** Builds a playable URI from a filename without stating the audio file. */
export function playableAudioUri(
  fileName: string | null,
  path: string,
): string | null {
  if (!fileName) {
    return null;
  }

  return new File(resolveDirectory(path), fileName).uri;
}

export function readMeta(path: string, id: string): unknown {
  return readJson<unknown>(metaLocation(path, id), null);
}

export async function readMetaAsync(
  path: string,
  id: string,
): Promise<unknown> {
  return readJsonAsync<unknown>(metaLocation(path, id), null);
}

export function writeMeta(path: string, meta: NoteMeta): void {
  writeJson(metaLocation(path, meta.id), serializeNoteMeta(meta));
}

export function readMarkdown(path: string, id: string): string | null {
  const text = readText(markdownLocation(path, id), null);
  const trimmed = text?.trim();
  return trimmed ? text : null;
}

export async function readMarkdownAsync(
  path: string,
  id: string,
): Promise<string | null> {
  const text = await readTextAsync(markdownLocation(path, id));
  const trimmed = text?.trim();
  return trimmed ? text : null;
}

/** Writes `{id}.md`, or deletes it when the body is empty. Returns hasMarkdown. */
export function writeMarkdown(
  path: string,
  id: string,
  markdown: string | null,
): boolean {
  const trimmed = markdown?.trim() ?? "";
  const location = markdownLocation(path, id);
  if (!trimmed || markdown == null) {
    deleteTextFile(location);
    return false;
  }

  writeText(location, markdown);
  return true;
}

export function parseBundleMeta(
  parsed: unknown,
  bundle: NoteBundle,
  path: string,
  createdAt: number,
): { meta: NoteMeta; repaired: boolean } {
  return parseNoteMeta(parsed, {
    id: bundle.id,
    audioFileName: linkedAudioName(bundle),
    recordingFileName: formatRecordingLabel(bundle.id),
    createdAt,
    hasMarkdownFile: bundle.markdown != null || markdownExists(path, bundle.id),
  });
}

export function resolveNoteLocation(
  id: string | undefined,
): NoteLocation | undefined {
  if (!id?.trim()) {
    return undefined;
  }

  const recordingId = id.trim();
  for (const path of CATALOG_DIRS) {
    const audio = findNoteFile(recordingId, AUDIO_EXTENSION, path);
    const meta = findNoteFile(recordingId, META_EXTENSION, path);
    const markdown = findNoteFile(recordingId, MARKDOWN_EXTENSION, path);
    if (audio == null && meta == null && markdown == null) {
      continue;
    }

    return {
      bundle: { id: recordingId, audio, meta, markdown },
      path,
    };
  }

  return undefined;
}

/** Meta-only lookup — does not stat audio or markdown. */
export function resolveNoteMetaLocation(
  id: string | undefined,
): { id: string; path: NoteDirectory } | undefined {
  if (!id?.trim()) {
    return undefined;
  }

  const recordingId = id.trim();
  for (const path of CATALOG_DIRS) {
    const file = new File(resolveDirectory(path), metaFileName(recordingId));
    if (file.exists) {
      return { id: recordingId, path };
    }
  }

  return undefined;
}

export async function moveNoteBundle(
  id: string,
  from: NoteDirectory,
  to: NoteDirectory,
): Promise<void> {
  const names = [audioFileName(id), metaFileName(id), markdownFileName(id)];
  for (const name of names) {
    const file = findFile({ path: from, name });
    if (file == null) {
      continue;
    }

    await moveFile(file.uri, {
      path: to,
      name,
      overwrite: true,
    });
  }
}

export function deleteNoteBundle(id: string, path: string): void {
  for (const name of [
    audioFileName(id),
    metaFileName(id),
    markdownFileName(id),
  ]) {
    const file = findFile({ path, name });
    if (file != null) {
      deleteFile(file.uri);
    }
  }
}
