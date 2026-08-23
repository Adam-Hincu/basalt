import { Directory, File } from "expo-file-system";

import {
  ensureDirectory,
  joinRelativePath,
  normalizeExtension,
  normalizeRelativePath,
} from "./paths";
import type { ListOptions, StoredDirectory, StoredFile } from "./types";

function matchesExtension(
  file: File,
  extensions: readonly string[] | undefined,
): boolean {
  if (extensions == null || extensions.length === 0) {
    return true;
  }

  const allowed = new Set(extensions.map(normalizeExtension));
  const extension = normalizeExtension(file.extension);
  if (allowed.has(extension)) {
    return true;
  }

  const lowerName = file.name.toLowerCase();
  for (const candidate of allowed) {
    if (candidate && lowerName.endsWith(candidate)) {
      return true;
    }
  }
  return false;
}

export function toStoredFile(file: File, directory: string): StoredFile {
  return {
    uri: file.uri,
    name: file.name,
    extension: normalizeExtension(file.extension),
    directory: normalizeRelativePath(directory),
    sizeBytes: file.size,
    createdAt: file.creationTime,
    modifiedAt: file.lastModified ?? file.modificationTime,
    mimeType: file.type,
  };
}

function toStoredDirectory(
  directory: Directory,
  parentPath: string,
): StoredDirectory {
  const path = joinRelativePath(parentPath, directory.name);
  return {
    uri: directory.uri,
    name: directory.name,
    path,
  };
}

/** Lists files under a storage path, optionally filtered by extension. */
export function listFiles(options: ListOptions = {}): StoredFile[] {
  const relative = normalizeRelativePath(options.path);
  const directory = ensureDirectory(relative, options.root);
  const files: StoredFile[] = [];

  for (const item of directory.list()) {
    if (!(item instanceof File)) {
      continue;
    }
    if (!matchesExtension(item, options.extensions)) {
      continue;
    }
    files.push(toStoredFile(item, relative));
  }

  return files;
}

/** Lists immediate child directories under a storage path. */
export function listDirectories(
  options: Omit<ListOptions, "extensions"> = {},
): StoredDirectory[] {
  const relative = normalizeRelativePath(options.path);
  const directory = ensureDirectory(relative, options.root);
  const directories: StoredDirectory[] = [];

  for (const item of directory.list()) {
    if (!(item instanceof Directory)) {
      continue;
    }
    directories.push(toStoredDirectory(item, relative));
  }

  return directories;
}
