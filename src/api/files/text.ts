import { File } from "expo-file-system";

import { ensureDirectory, normalizeRelativePath } from "./paths";
import type { StorageRoot } from "./types";

export type TextLocation = {
  root?: StorageRoot;
  path: string;
  name: string;
};

function resolveTextFile(location: TextLocation): File {
  const directory = ensureDirectory(
    normalizeRelativePath(location.path),
    location.root,
  );
  return new File(directory, location.name);
}

/** True when the text file exists on disk. */
export function textFileExists(location: TextLocation): boolean {
  return resolveTextFile(location).exists;
}

/** Reads a text file. Returns `fallback` when missing or unreadable. */
export function readText(
  location: TextLocation,
  fallback: string | null = null,
): string | null {
  const file = resolveTextFile(location);
  if (!file.exists) {
    return fallback;
  }

  try {
    const text = file.textSync();
    return text.length > 0 ? text : fallback;
  } catch {
    return fallback;
  }
}

/** Async text read. Returns `null` when missing or unreadable. */
export async function readTextAsync(
  location: TextLocation,
): Promise<string | null> {
  const file = resolveTextFile(location);
  if (!file.exists) {
    return null;
  }

  try {
    const text = await file.text();
    return text.length > 0 ? text : null;
  } catch {
    return null;
  }
}

/** Writes a text file, creating it when needed. */
export function writeText(location: TextLocation, value: string): void {
  const file = resolveTextFile(location);
  if (!file.exists) {
    file.create();
  }
  file.write(value);
}

/** Deletes a text file. No-ops when it is already gone. */
export function deleteTextFile(location: TextLocation): void {
  const file = resolveTextFile(location);
  if (file.exists) {
    file.delete();
  }
}
