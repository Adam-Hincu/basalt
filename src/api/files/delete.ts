import { fail, fromUnknown, ok } from "./error";
import { openDirectory, openFile, resolve } from "./location";
import { list } from "./query";
import type { FileResult, FileTarget } from "./types";

export type RemoveInput = {
  target: FileTarget;
  /** Required when deleting a directory that still has children. */
  recursive?: boolean;
};

export type RemoveOutput = {
  uri: string;
};

export async function remove(input: RemoveInput): Promise<FileResult<RemoveOutput>> {
  const resolved = resolve(input.target);
  if (!resolved.ok) {
    return resolved;
  }
  if (!resolved.data.exists || resolved.data.kind == null) {
    return fail({
      code: "not-found",
      message: `Nothing exists at '${resolved.data.uri}'`,
      path: resolved.data.uri,
    });
  }

  if (resolved.data.kind === "directory" && input.recursive !== true) {
    const children = await list({ target: { uri: resolved.data.uri } });
    if (!children.ok) {
      return children;
    }
    if (children.data.entries.length > 0) {
      return fail({
        code: "not-empty",
        message: `Directory is not empty: '${resolved.data.uri}'`,
        path: resolved.data.uri,
      });
    }
  }

  const handle =
    resolved.data.kind === "directory"
      ? openDirectory(resolved.data)
      : openFile(resolved.data);
  if (!handle.ok) {
    return handle;
  }

  try {
    handle.data.delete();
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.data.uri));
  }

  const leftover = resolve({ uri: resolved.data.uri });
  if (!leftover.ok) {
    return leftover;
  }
  if (leftover.data.exists) {
    return fail({
      code: "io",
      message: `Delete completed but '${resolved.data.uri}' still exists`,
      path: resolved.data.uri,
    });
  }

  return ok({ uri: resolved.data.uri });
}
