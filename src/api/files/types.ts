export type StorageRoot = "document" | "cache";

/** A file entry in app storage. */
export type StoredFile = {
  uri: string;
  /** Filename including extension. */
  name: string;
  /** Normalized extension including the leading dot (e.g. `.m4a`). */
  extension: string;
  /** Relative directory under the storage root (e.g. `recordings`). */
  directory: string;
  sizeBytes: number;
  createdAt: number | null;
  modifiedAt: number | null;
  mimeType: string;
};

/** A directory entry in app storage. */
export type StoredDirectory = {
  uri: string;
  name: string;
  /** Relative path under the storage root. */
  path: string;
};

export type ListOptions = {
  root?: StorageRoot;
  /** Relative path under the root. Empty / omitted lists the root itself. */
  path?: string;
  /**
   * When set, only files whose extension matches are returned.
   * Accepts values with or without a leading dot (`.m4a` / `m4a`).
   */
  extensions?: readonly string[];
};
