import { File } from "expo-file-system";

import { toStoredFile } from "./list";
import {
  ensureDirectory,
  normalizeExtension,
  normalizeRelativePath,
  resolveDirectory,
} from "./paths";
import type { StorageRoot, StoredFile } from "./types";

export type FileDestination = {
  root?: StorageRoot;
  /** Relative directory under the root. */
  path: string;
  /** Destination filename including extension. Defaults to the source name. */
  name?: string;
  /** When true, replaces an existing file at the destination. */
  overwrite?: boolean;
};

function requireExistingFile(uri: string): File {
  const file = new File(uri);
  if (!file.exists) {
    throw new Error("File is missing");
  }
  return file;
}

function requireFileName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error("File name cannot be empty");
  }
  return trimmed;
}

function prepareDestination(
  destination: FileDestination,
  fallbackName: string,
): { relative: string; file: File } {
  const relative = normalizeRelativePath(destination.path);
  const directory = ensureDirectory(relative, destination.root);
  const name = requireFileName(destination.name?.trim() || fallbackName);
  const file = new File(directory, name);

  if (file.exists) {
    if (!destination.overwrite) {
      throw new Error("Destination file already exists");
    }
    file.delete();
  }

  return { relative, file };
}

/** Returns metadata for an existing file URI, or `null` if it does not exist. */
export function getFile(uri: string, directory = ""): StoredFile | null {
  const file = new File(uri);
  if (!file.exists) {
    return null;
  }
  return toStoredFile(file, directory);
}

/** Finds a file by name under a storage path without listing the directory. */
export function findFile(input: {
  root?: StorageRoot;
  path?: string;
  name: string;
}): StoredFile | null {
  const name = input.name.trim();
  if (!name) {
    return null;
  }

  const relative = normalizeRelativePath(input.path);
  const file = new File(resolveDirectory(relative, input.root), name);
  if (!file.exists) {
    return null;
  }

  return toStoredFile(file, relative);
}

/** Deletes a file by URI. No-ops when the file is already gone. */
export function deleteFile(uri: string): void {
  if (!uri) {
    return;
  }

  const file = new File(uri);
  if (!file.exists) {
    return;
  }
  file.delete();
}

/**
 * Renames a file on disk (changes the filename, not a display label).
 * `newName` should include the extension.
 */
export function renameFile(uri: string, newName: string): StoredFile {
  const trimmed = requireFileName(newName);
  const file = requireExistingFile(uri);
  const parent = file.parentDirectory;
  const collision = new File(parent, trimmed);

  if (collision.exists && collision.uri !== file.uri) {
    throw new Error("A file with that name already exists");
  }

  file.rename(trimmed);
  return toStoredFile(file, "");
}

/** Moves a file into a destination directory. */
export async function moveFile(
  sourceUri: string,
  destination: FileDestination,
): Promise<StoredFile> {
  const source = requireExistingFile(sourceUri);
  const { relative, file: dest } = prepareDestination(
    destination,
    source.name,
  );
  await source.move(dest);
  return toStoredFile(dest, relative);
}

/** Copies a file into a destination directory. */
export async function copyFile(
  sourceUri: string,
  destination: FileDestination,
): Promise<StoredFile> {
  const source = requireExistingFile(sourceUri);
  const { relative, file: dest } = prepareDestination(
    destination,
    source.name,
  );
  await source.copy(dest);
  return toStoredFile(dest, relative);
}

/** Creates an empty file (or overwrites via recreate) and returns its metadata. */
export function createFile(input: {
  root?: StorageRoot;
  path: string;
  name: string;
  overwrite?: boolean;
}): StoredFile {
  const relative = normalizeRelativePath(input.path);
  const directory = ensureDirectory(relative, input.root);
  const name = requireFileName(input.name);
  const file = new File(directory, name);

  if (file.exists) {
    if (!input.overwrite) {
      throw new Error("File already exists");
    }
    file.delete();
  }

  file.create();
  return toStoredFile(file, relative);
}

export function fileIdFromName(name: string, extension: string): string {
  const normalized = normalizeExtension(extension);
  if (!normalized) {
    return name;
  }
  const pattern = new RegExp(`${normalized.replace(".", "\\.")}$`, "i");
  return name.replace(pattern, "");
}
