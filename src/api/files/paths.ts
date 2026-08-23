import { Directory, Paths } from "expo-file-system";

import type { StorageRoot } from "./types";

export function resolveRoot(root: StorageRoot = "document"): Directory {
  return root === "cache" ? Paths.cache : Paths.document;
}

/** Normalizes a relative path (`a/b`, `/a/b/`, `a\\b` → `a/b`). */
export function normalizeRelativePath(path = ""): string {
  return path
    .replace(/\\/g, "/")
    .split("/")
    .filter((segment) => segment.length > 0 && segment !== ".")
    .join("/");
}

export function normalizeExtension(extension: string): string {
  const trimmed = extension.trim().toLowerCase();
  if (!trimmed) {
    return "";
  }
  return trimmed.startsWith(".") ? trimmed : `.${trimmed}`;
}

export function joinRelativePath(...parts: string[]): string {
  return normalizeRelativePath(parts.join("/"));
}

/** Resolves a relative path under a storage root without creating it. */
export function resolveDirectory(
  path = "",
  root: StorageRoot = "document",
): Directory {
  const relative = normalizeRelativePath(path);
  if (!relative) {
    return resolveRoot(root);
  }
  return new Directory(resolveRoot(root), ...relative.split("/"));
}

/** Ensures a relative directory exists under a storage root and returns it. */
export function ensureDirectory(
  path = "",
  root: StorageRoot = "document",
): Directory {
  const directory = resolveDirectory(path, root);
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}
