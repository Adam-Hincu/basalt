import { fail, fromUnknown, invalid, ok } from "./error";
import { openFile, parentUri, probe, resolve } from "./location";
import type { FileEncoding, FileResult, FileTarget } from "./types";

export type UpdateInput = {
  target: FileTarget;
  contents: string | Uint8Array;
  encoding?: FileEncoding;
  append?: boolean;
};

export type UpdateOutput = {
  uri: string;
  size: number;
};

export async function update(input: UpdateInput): Promise<FileResult<UpdateOutput>> {
  if (typeof input.contents !== "string" && !(input.contents instanceof Uint8Array)) {
    return invalid("Contents must be a string or Uint8Array");
  }
  if (input.contents instanceof Uint8Array && input.encoding != null) {
    return invalid("encoding does not apply to Uint8Array contents");
  }

  const resolved = resolve(input.target);
  if (!resolved.ok) {
    return resolved;
  }
  if (!resolved.data.exists) {
    return fail({
      code: "not-found",
      message: `File does not exist at '${resolved.data.uri}'`,
      path: resolved.data.uri,
    });
  }

  const parent = probe(parentUri(resolved.data.uri));
  if (!parent.ok) {
    return parent;
  }
  if (!parent.data.exists) {
    return fail({
      code: "not-found",
      message: `Parent directory does not exist at '${parent.data.uri}'`,
      path: parent.data.uri,
    });
  }
  if (parent.data.kind !== "directory") {
    return fail({
      code: "not-a-directory",
      message: `Parent path is not a directory: '${parent.data.uri}'`,
      path: parent.data.uri,
    });
  }

  const file = openFile(resolved.data);
  if (!file.ok) {
    return file;
  }

  try {
    if (typeof input.contents === "string") {
      file.data.writeSync(input.contents, {
        append: input.append === true,
        encoding: input.encoding === "base64" ? "base64" : "utf8",
      });
    } else {
      file.data.writeSync(input.contents, { append: input.append === true });
    }
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.data.uri));
  }

  const written = probe(resolved.data.uri);
  if (!written.ok) {
    return written;
  }
  if (!written.data.exists || written.data.kind !== "file") {
    return fail({
      code: "io",
      message: `Write completed but '${resolved.data.uri}' is not a readable file`,
      path: resolved.data.uri,
    });
  }

  try {
    return ok({ uri: resolved.data.uri, size: file.data.size });
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.data.uri));
  }
}
