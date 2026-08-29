import { fail, fromUnknown, invalid, ok } from "./error";
import {
  containsUri,
  fileName,
  joinUri,
  openDirectory,
  openFile,
  parentUri,
  probe,
  resolve,
  sameUri,
  type Resolved,
} from "./location";
import { remove } from "./delete";
import type { FileRef, FileResult, FileTarget } from "./types";

export type RelocateInput = {
  from: FileTarget;
  to: FileTarget;
  overwrite?: boolean;
};

export type RenameInput = {
  target: FileTarget;
  name: string;
  overwrite?: boolean;
};

export async function move(input: RelocateInput): Promise<FileResult<FileRef>> {
  return relocate(input, "move");
}

export async function copy(input: RelocateInput): Promise<FileResult<FileRef>> {
  return relocate(input, "copy");
}

export async function rename(input: RenameInput): Promise<FileResult<FileRef>> {
  if (typeof input.name !== "string") {
    return invalid("Name must be a string");
  }
  if (input.name.includes("/") || input.name.includes("\\")) {
    return invalid("Rename name must be a single path segment", input.name);
  }

  const source = resolve(input.target);
  if (!source.ok) {
    return source;
  }
  if (!source.data.exists || source.data.kind == null) {
    return fail({
      code: "not-found",
      message: `Nothing exists at '${source.data.uri}'`,
      path: source.data.uri,
    });
  }

  const destUri = joinUri(parentUri(source.data.uri), input.name);
  if (!destUri.ok) {
    return destUri;
  }

  return relocate(
    {
      from: { uri: source.data.uri },
      to: { uri: destUri.data },
      overwrite: input.overwrite,
    },
    "move",
  );
}

async function relocate(
  input: RelocateInput,
  mode: "move" | "copy",
): Promise<FileResult<FileRef>> {
  const source = resolve(input.from);
  if (!source.ok) {
    return source;
  }
  if (!source.data.exists || source.data.kind == null) {
    return fail({
      code: "not-found",
      message: `Nothing exists at '${source.data.uri}'`,
      path: source.data.uri,
    });
  }

  const dest = resolve(input.to);
  if (!dest.ok) {
    return dest;
  }

  const same = sameUri(source.data.uri, dest.data.uri);
  if (!same.ok) {
    return same;
  }
  if (same.data) {
    return fail({
      code: "conflict",
      message: `Source and destination are the same path: '${source.data.uri}'`,
      path: dest.data.uri,
    });
  }

  if (source.data.kind === "directory") {
    const nested = containsUri(source.data.uri, dest.data.uri);
    if (!nested.ok) {
      return nested;
    }
    if (nested.data) {
      return fail({
        code: "conflict",
        message: `Cannot ${mode} a directory into itself or a descendant`,
        path: dest.data.uri,
      });
    }
  }

  const parent = probe(parentUri(dest.data.uri));
  if (!parent.ok) {
    return parent;
  }
  if (!parent.data.exists) {
    return fail({
      code: "not-found",
      message: `Destination parent does not exist at '${parent.data.uri}'`,
      path: parent.data.uri,
    });
  }
  if (parent.data.kind !== "directory") {
    return fail({
      code: "not-a-directory",
      message: `Destination parent is not a directory: '${parent.data.uri}'`,
      path: parent.data.uri,
    });
  }

  if (dest.data.exists) {
    if (input.overwrite !== true) {
      return fail({
        code: "already-exists",
        message: `Destination already exists at '${dest.data.uri}'`,
        path: dest.data.uri,
      });
    }
    if (dest.data.kind !== source.data.kind) {
      return fail({
        code: "conflict",
        message: `Cannot overwrite a ${dest.data.kind} with a ${source.data.kind}`,
        path: dest.data.uri,
      });
    }
    const cleared = await remove({
      target: { uri: dest.data.uri },
      recursive: dest.data.kind === "directory",
    });
    if (!cleared.ok) {
      return cleared;
    }
  }

  const fromHandle = openHandle(source.data);
  const toHandle = openHandle({
    uri: dest.data.uri,
    exists: false,
    kind: source.data.kind,
  });
  if (!fromHandle.ok) {
    return fromHandle;
  }
  if (!toHandle.ok) {
    return toHandle;
  }

  try {
    if (mode === "copy") {
      await fromHandle.data.copy(toHandle.data, { overwrite: false });
    } else {
      await fromHandle.data.move(toHandle.data, { overwrite: false });
    }
  } catch (cause) {
    return fail(fromUnknown(cause, dest.data.uri));
  }

  const result = probe(dest.data.uri);
  if (!result.ok) {
    return result;
  }
  if (!result.data.exists || result.data.kind !== source.data.kind) {
    return fail({
      code: "io",
      message: `${mode} completed but '${dest.data.uri}' is not a ${source.data.kind}`,
      path: dest.data.uri,
    });
  }

  return ok({
    uri: result.data.uri,
    kind: result.data.kind,
    name: fileName(result.data.uri),
  });
}

function openHandle(resolved: Resolved) {
  return resolved.kind === "directory" ? openDirectory(resolved) : openFile(resolved);
}
