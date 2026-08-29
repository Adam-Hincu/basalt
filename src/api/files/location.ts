import { Directory, File, Paths } from "expo-file-system";

import { fail, fromUnknown, invalid, ok } from "./error";
import type { FileKind, FileResult, FileRoot, FileTarget } from "./types";

export type Resolved = {
  uri: string;
  exists: boolean;
  kind: FileKind | null;
};

const NAME_MAX = 255;

export function resolve(target: FileTarget): FileResult<Resolved> {
  const built = toUri(target);
  if (!built.ok) {
    return built;
  }

  return probe(built.data);
}

export function probe(uri: string): FileResult<Resolved> {
  try {
    const info = Paths.info(uri);
    return ok({
      uri,
      exists: info.exists,
      kind: !info.exists || info.isDirectory == null
        ? null
        : info.isDirectory
          ? "directory"
          : "file",
    });
  } catch (cause) {
    return fail(fromUnknown(cause, uri));
  }
}

export function openFile(resolved: Resolved): FileResult<File> {
  if (resolved.exists && resolved.kind === "directory") {
    return fail({
      code: "not-a-file",
      message: `Expected a file at '${resolved.uri}'`,
      path: resolved.uri,
    });
  }

  try {
    return ok(new File(resolved.uri));
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.uri));
  }
}

export function openDirectory(resolved: Resolved): FileResult<Directory> {
  if (resolved.exists && resolved.kind === "file") {
    return fail({
      code: "not-a-directory",
      message: `Expected a directory at '${resolved.uri}'`,
      path: resolved.uri,
    });
  }

  try {
    return ok(new Directory(resolved.uri));
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.uri));
  }
}

export function parentUri(uri: string): string {
  return Paths.dirname(uri);
}

export function fileName(uri: string): string {
  return Paths.basename(uri);
}

export function sameUri(left: string, right: string): FileResult<boolean> {
  const a = normalizeUri(left);
  if (!a.ok) {
    return a;
  }
  const b = normalizeUri(right);
  if (!b.ok) {
    return b;
  }
  return ok(a.data === b.data);
}

export function containsUri(parent: string, child: string): FileResult<boolean> {
  const root = normalizeUri(parent);
  if (!root.ok) {
    return root;
  }
  const next = normalizeUri(child);
  if (!next.ok) {
    return next;
  }
  return ok(next.data === root.data || next.data.startsWith(`${root.data}/`));
}

export function joinUri(base: string, name: string): FileResult<string> {
  const checked = validateName(name);
  if (!checked.ok) {
    return checked;
  }

  try {
    return ok(Paths.join(base, name));
  } catch (cause) {
    return fail(fromUnknown(cause, base));
  }
}

function toUri(target: FileTarget): FileResult<string> {
  if ("uri" in target) {
    return parseUri(target.uri);
  }

  const root = rootDirectory(target.root);
  if (!root.ok) {
    return root;
  }

  if (typeof target.path !== "string") {
    return invalid("Path must be a string");
  }

  const segments = splitPath(target.path);
  if (!segments.ok) {
    return segments;
  }

  if (segments.data.length === 0) {
    return ok(root.data.uri);
  }

  try {
    return ok(Paths.join(root.data.uri, ...segments.data));
  } catch (cause) {
    return fail(fromUnknown(cause, root.data.uri));
  }
}

function parseUri(uri: string): FileResult<string> {
  if (typeof uri !== "string" || uri.trim().length === 0) {
    return invalid("URI must be a non-empty string");
  }

  if (!uri.startsWith("file:")) {
    return invalid(`Only file:// URIs are supported, received '${uri}'`, uri);
  }

  try {
    return ok(Paths.normalize(uri));
  } catch (cause) {
    return fail(fromUnknown(cause, uri));
  }
}

function rootDirectory(root: FileRoot): FileResult<Directory> {
  try {
    switch (root) {
      case "document":
        return ok(Paths.document);
      case "cache":
        return ok(Paths.cache);
      case "tmp":
        return ok(new Directory(Paths.document.parentDirectory, "tmp"));
      case "support":
        return ok(
          new Directory(
            Paths.document.parentDirectory,
            "Library",
            "Application Support",
          ),
        );
      default:
        return invalid(`Unknown file root '${String(root)}'`);
    }
  } catch (cause) {
    return fail(fromUnknown(cause));
  }
}

function splitPath(path: string): FileResult<string[]> {
  let next = path.split("\\").join("/");
  if (next.startsWith("/")) {
    next = next.slice(1);
  }
  if (next.endsWith("/")) {
    next = next.slice(0, -1);
  }
  if (next.length === 0) {
    return ok([]);
  }

  const segments: string[] = [];
  for (const name of next.split("/")) {
    const checked = validateName(name);
    if (!checked.ok) {
      return checked;
    }
    segments.push(name);
  }

  return ok(segments);
}

function validateName(name: string): FileResult<string> {
  if (name.length === 0) {
    return invalid("Path contains an empty segment");
  }
  if (name === "." || name === "..") {
    return invalid(`Path segment '${name}' is not allowed`);
  }
  if (name.includes("\0")) {
    return fail({
      code: "invalid-name",
      message: "File names cannot contain a null byte",
    });
  }
  if (name.length > NAME_MAX) {
    return fail({
      code: "invalid-name",
      message: `File name exceeds ${NAME_MAX} characters`,
    });
  }
  return ok(name);
}

function normalizeUri(uri: string): FileResult<string> {
  try {
    return ok(trimSlash(Paths.normalize(uri)));
  } catch (cause) {
    return fail(fromUnknown(cause, uri));
  }
}

function trimSlash(uri: string): string {
  return uri.length > 1 && uri.endsWith("/") ? uri.slice(0, -1) : uri;
}
