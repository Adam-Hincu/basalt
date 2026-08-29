import { fail, fromUnknown, invalid, ok } from "./error";
import { openFile, resolve } from "./location";
import type { FileEncoding, FileResult, FileTarget } from "./types";

export type ReadEncoding = FileEncoding | "bytes";

export type ReadInput = {
  target: FileTarget;
  encoding?: ReadEncoding;
};

export type ReadOutput =
  | { uri: string; encoding: "utf8"; text: string }
  | { uri: string; encoding: "base64"; text: string }
  | { uri: string; encoding: "bytes"; bytes: Uint8Array };

export async function read(input: ReadInput): Promise<FileResult<ReadOutput>> {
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

  const file = openFile(resolved.data);
  if (!file.ok) {
    return file;
  }

  const encoding = input.encoding ?? "utf8";

  try {
    if (encoding === "bytes") {
      return ok({
        uri: resolved.data.uri,
        encoding,
        bytes: await file.data.bytes(),
      });
    }
    if (encoding === "base64") {
      return ok({
        uri: resolved.data.uri,
        encoding,
        text: await file.data.base64(),
      });
    }
    if (encoding === "utf8") {
      return ok({
        uri: resolved.data.uri,
        encoding,
        text: await file.data.text(),
      });
    }
    return invalid(`Unsupported read encoding '${String(encoding)}'`, resolved.data.uri);
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.data.uri));
  }
}
