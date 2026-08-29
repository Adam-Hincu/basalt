export type FileRoot = "document" | "cache" | "tmp" | "support";

export type FileKind = "file" | "directory";

/** Sandbox-relative path, or a `file://` URI returned by a previous call. */
export type FileTarget =
  | { root: FileRoot; path: string }
  | { uri: string };

export type FileEncoding = "utf8" | "base64";

export type FileErrorCode =
  | "invalid-input"
  | "invalid-name"
  | "not-found"
  | "already-exists"
  | "not-a-file"
  | "not-a-directory"
  | "not-empty"
  | "permission"
  | "no-space"
  | "conflict"
  | "io";

export type FileError = {
  code: FileErrorCode;
  message: string;
  path?: string;
  /** NSCocoaErrorDomain code when the native error carries one. */
  cocoa?: number;
  /** Expo exception name or native error code string. */
  native?: string;
  cause?: unknown;
};

export type FileResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: FileError };

export type FileRef = {
  uri: string;
  kind: FileKind;
  name: string;
};

export type FileStat = FileRef & {
  size: number | null;
  created: number | null;
  modified: number | null;
  md5?: string;
};
