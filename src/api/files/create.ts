import { fail, fromUnknown, invalid, ok } from "./error";
import { fileName, openDirectory, openFile, parentUri, probe, resolve } from "./location";
import { update } from "./update";
import type { FileEncoding, FileKind, FileRef, FileResult, FileTarget } from "./types";

export type CreateInput = {
  target: FileTarget;
  kind: FileKind;
  /** File contents. Invalid for directories. */
  contents?: string | Uint8Array;
  encoding?: FileEncoding;
  /** Create missing parent directories. Default false. */
  intermediates?: boolean;
};

export async function create(input: CreateInput): Promise<FileResult<FileRef>> {
  if (input.kind !== "file" && input.kind !== "directory") {
    return invalid(`Unknown kind '${String(input.kind)}'`);
  }
  if (input.kind === "directory" && input.contents !== undefined) {
    return invalid("Directory create cannot include contents");
  }

  const resolved = resolve(input.target);
  if (!resolved.ok) {
    return resolved;
  }
  if (resolved.data.exists) {
    return fail({
      code: "already-exists",
      message:
        resolved.data.kind === "directory"
          ? `A directory already exists at '${resolved.data.uri}'`
          : `A file already exists at '${resolved.data.uri}'`,
      path: resolved.data.uri,
    });
  }

  const parent = probe(parentUri(resolved.data.uri));
  if (!parent.ok) {
    return parent;
  }
  if (!parent.data.exists) {
    if (input.intermediates !== true) {
      return fail({
        code: "not-found",
        message: `Parent directory does not exist at '${parent.data.uri}'`,
        path: parent.data.uri,
      });
    }
  } else if (parent.data.kind !== "directory") {
    return fail({
      code: "not-a-directory",
      message: `Parent path is not a directory: '${parent.data.uri}'`,
      path: parent.data.uri,
    });
  }

  const created =
    input.kind === "directory"
      ? makeDirectory(resolved.data.uri, input.intermediates === true)
      : makeFile(resolved.data.uri, input.intermediates === true);
  if (!created.ok) {
    return created;
  }

  if (input.contents === undefined) {
    return created;
  }

  const written = await update({
    target: { uri: created.data.uri },
    contents: input.contents,
    encoding: input.encoding,
  });
  if (!written.ok) {
    return written;
  }

  return created;
}

function makeFile(uri: string, intermediates: boolean): FileResult<FileRef> {
  const file = openFile({ uri, exists: false, kind: null });
  if (!file.ok) {
    return file;
  }

  try {
    file.data.create({ intermediates, overwrite: false });
  } catch (cause) {
    return fail(fromUnknown(cause, uri));
  }

  const check = probe(uri);
  if (!check.ok) {
    return check;
  }
  if (!check.data.exists || check.data.kind !== "file") {
    return fail({
      code: "io",
      message: `File was not created at '${uri}'`,
      path: uri,
    });
  }

  return ok({ uri, kind: "file", name: fileName(uri) });
}

function makeDirectory(uri: string, intermediates: boolean): FileResult<FileRef> {
  const directory = openDirectory({ uri, exists: false, kind: null });
  if (!directory.ok) {
    return directory;
  }

  try {
    directory.data.create({ intermediates, overwrite: false, idempotent: false });
  } catch (cause) {
    return fail(fromUnknown(cause, uri));
  }

  const check = probe(uri);
  if (!check.ok) {
    return check;
  }
  if (!check.data.exists || check.data.kind !== "directory") {
    return fail({
      code: "io",
      message: `Directory was not created at '${uri}'`,
      path: uri,
    });
  }

  return ok({ uri, kind: "directory", name: fileName(uri) });
}
