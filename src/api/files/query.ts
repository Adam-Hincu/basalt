import { fail, fromUnknown, ok } from "./error";
import {
  fileName,
  openDirectory,
  openFile,
  probe,
  resolve,
  type Resolved,
} from "./location";
import type { FileRef, FileResult, FileStat, FileTarget } from "./types";

export type ExistsOutput = {
  uri: string;
  exists: boolean;
  kind: FileStat["kind"] | null;
};

export type StatInput = {
  target: FileTarget;
  md5?: boolean;
};

export type ListInput = {
  target: FileTarget;
  recursive?: boolean;
};

export type ListOutput = {
  uri: string;
  entries: FileRef[];
};

export async function exists(target: FileTarget): Promise<FileResult<ExistsOutput>> {
  const resolved = resolve(target);
  if (!resolved.ok) {
    return resolved;
  }

  return ok({
    uri: resolved.data.uri,
    exists: resolved.data.exists,
    kind: resolved.data.kind,
  });
}

export async function stat(input: StatInput): Promise<FileResult<FileStat>> {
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

  try {
    if (resolved.data.kind === "directory") {
      const directory = openDirectory(resolved.data);
      if (!directory.ok) {
        return directory;
      }
      const info = directory.data.info();
      return ok({
        uri: resolved.data.uri,
        kind: "directory",
        name: fileName(resolved.data.uri),
        size: info.size ?? null,
        created: info.creationTime ?? null,
        modified: info.modificationTime ?? null,
      });
    }

    const file = openFile(resolved.data);
    if (!file.ok) {
      return file;
    }
    const info = file.data.info({ md5: input.md5 === true });
    return ok({
      uri: resolved.data.uri,
      kind: "file",
      name: fileName(resolved.data.uri),
      size: info.size ?? null,
      created: info.creationTime ?? null,
      modified: info.modificationTime ?? null,
      md5: info.md5,
    });
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.data.uri));
  }
}

export async function list(input: ListInput): Promise<FileResult<ListOutput>> {
  const resolved = resolve(input.target);
  if (!resolved.ok) {
    return resolved;
  }
  if (!resolved.data.exists) {
    return fail({
      code: "not-found",
      message: `Directory does not exist at '${resolved.data.uri}'`,
      path: resolved.data.uri,
    });
  }

  const entries = collect(resolved.data, input.recursive === true);
  if (!entries.ok) {
    return entries;
  }

  return ok({ uri: resolved.data.uri, entries: entries.data });
}

function collect(resolved: Resolved, recursive: boolean): FileResult<FileRef[]> {
  const directory = openDirectory(resolved);
  if (!directory.ok) {
    return directory;
  }

  let items;
  try {
    items = directory.data.list();
  } catch (cause) {
    return fail(fromUnknown(cause, resolved.uri));
  }

  const entries: FileRef[] = [];

  for (const item of items) {
    const child = probe(item.uri);
    if (!child.ok) {
      return child;
    }
    if (!child.data.exists || child.data.kind == null) {
      return fail({
        code: "io",
        message: `Directory listing returned a path that could not be read: '${item.uri}'`,
        path: item.uri,
      });
    }

    entries.push({
      uri: child.data.uri,
      kind: child.data.kind,
      name: fileName(child.data.uri),
    });

    if (recursive && child.data.kind === "directory") {
      const nested = collect(child.data, true);
      if (!nested.ok) {
        return nested;
      }
      entries.push(...nested.data);
    }
  }

  return ok(entries);
}
