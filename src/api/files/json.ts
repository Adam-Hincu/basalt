import { File } from "expo-file-system";

import { ensureDirectory, normalizeRelativePath } from "./paths";
import type { StorageRoot } from "./types";

export type JsonLocation = {
  root?: StorageRoot;
  path: string;
  name: string;
};

function resolveJsonFile(location: JsonLocation): File {
  const directory = ensureDirectory(
    normalizeRelativePath(location.path),
    location.root,
  );
  return new File(directory, location.name);
}

/** Reads and parses a JSON file. Returns `fallback` when missing or invalid. */
export function readJson<T>(location: JsonLocation, fallback: T): T {
  const file = resolveJsonFile(location);
  if (!file.exists) {
    return fallback;
  }

  try {
    const parsed: unknown = JSON.parse(file.textSync());
    return parsed as T;
  } catch {
    return fallback;
  }
}

/** Async JSON read. Returns `fallback` when missing or invalid. */
export async function readJsonAsync<T>(
  location: JsonLocation,
  fallback: T,
): Promise<T> {
  const file = resolveJsonFile(location);
  if (!file.exists) {
    return fallback;
  }

  try {
    return (await file.json()) as T;
  } catch {
    return fallback;
  }
}

/** Writes a JSON value, creating the file when needed. */
export function writeJson(location: JsonLocation, value: unknown): void {
  const file = resolveJsonFile(location);
  if (!file.exists) {
    file.create();
  }
  file.write(JSON.stringify(value));
}
