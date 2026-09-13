import { File, FileMode, Paths } from "expo-file-system";
import {
  createUploadTask,
  FileSystemSessionType,
  FileSystemUploadType,
} from "expo-file-system/legacy";

import { isAborted } from "./abort";
import {
  CHUNK_BYTES,
  NATIVE_UPLOAD_WAIT_MS,
  NATIVE_UPLOAD_WAIT_TRIES,
} from "./config";
import { error, fail, ok } from "./error";
import { jobChanged } from "./notify";
import { savePersisted } from "./persist";
import type { BasaltResult, PersistedJob } from "./types";

type GeminiFile = {
  name?: string;
  uri?: string;
};

type UploadQuery = {
  status: string;
  sizeReceived: number;
  file?: GeminiFile;
};

export async function uploadGeminiFile(
  snapshot: PersistedJob,
): Promise<BasaltResult<{ snapshot: PersistedJob; file: GeminiFile }>> {
  const session = snapshot.upload;
  if (!session) {
    return fail(error("UPLOAD", "Missing Gemini upload session"));
  }

  const source = openSource(snapshot.fileUri, snapshot.byteSize);
  if (!source.ok) {
    return source;
  }

  const settled = await waitForNativeProgress(snapshot);
  if (!settled.ok) {
    return settled;
  }
  snapshot = settled.data;

  const queried = await queryUpload(session.url);
  if (!queried.ok) {
    return queried;
  }

  if (queried.data.status === "cancelled") {
    return fail(error("UPLOAD", "Gemini upload session was cancelled"));
  }

  const already = fileFromQuery(queried.data, snapshot);
  if (already) {
    return ok({
      snapshot: persistFile(snapshot, already, queried.data.sizeReceived, false),
      file: already,
    });
  }

  if (queried.data.status === "final") {
    return finalizeIfNeeded(snapshot);
  }

  let offset = queried.data.sizeReceived;
  snapshot = persistOffset(snapshot, offset, false);

  while (offset < snapshot.byteSize) {
    if (isAborted()) {
      return fail(error("CANCELLED", "Job was cancelled", false));
    }
    const remaining = snapshot.byteSize - offset;
    const chunkSize = Math.min(CHUNK_BYTES, remaining);
    const finalize = offset + chunkSize >= snapshot.byteSize;
    const payload = payloadFile(source.data, snapshot, offset, chunkSize);
    if (!payload.ok) {
      return payload;
    }

    snapshot = persistOffset(snapshot, offset, true);
    const uploaded = await sendChunkWithRetry({
      file: payload.data.file,
      url: session.url,
      headers: session.headers,
      offset,
      byteSize: chunkSize,
      finalize,
      onOffset: (next) => {
        snapshot = persistOffset(snapshot, next, true);
      },
    });

    if (payload.data.temporary) {
      removeQuietly(payload.data.file);
    }

    if (!uploaded.ok) {
      persistOffset(snapshot, offset, false);
      return uploaded;
    }

    offset += chunkSize;
    const extracted = extractGeminiFile(uploaded.data.body);
    snapshot = persistFile(snapshot, extracted, offset, false);

    if (extracted?.name || extracted?.uri) {
      return ok({ snapshot, file: extracted });
    }
  }

  const finalized = await finalizeIfNeeded(snapshot);
  if (!finalized.ok) {
    return finalized;
  }
  if (finalized.data.file.name || finalized.data.file.uri) {
    return ok(finalized.data);
  }

  return fail(error("UPLOAD", "Gemini finalize did not return a file name"));
}

export async function queryUpload(uploadUrl: string): Promise<BasaltResult<UploadQuery>> {
  try {
    const response = await fetch(uploadUrl, {
      method: "POST",
      headers: {
        "Content-Length": "0",
        "X-Goog-Upload-Command": "query",
      },
    });
    const body = await response.text();
    const status = header(response.headers, "x-goog-upload-status") ?? "";
    const received = Number(header(response.headers, "x-goog-upload-size-received") ?? "0");

    if (!response.ok) {
      return fail(
        error("UPLOAD", `Gemini upload query failed (${response.status})`, response.status >= 500, {
          status: response.status,
        }),
      );
    }

    return ok({
      status: status.toLowerCase(),
      sizeReceived: Number.isFinite(received) ? Math.max(0, received) : 0,
      file: extractGeminiFile(body),
    });
  } catch (cause) {
    return fail(
      error("UPLOAD", "Could not query the Gemini upload session", true, {
        cause: String(cause),
      }),
    );
  }
}

async function waitForNativeProgress(
  snapshot: PersistedJob,
): Promise<BasaltResult<PersistedJob>> {
  const session = snapshot.upload;
  if (!session?.inFlight) {
    return ok(snapshot);
  }

  let last = session.offset;
  for (let i = 0; i < NATIVE_UPLOAD_WAIT_TRIES; i += 1) {
    if (isAborted()) {
      return fail(error("CANCELLED", "Job was cancelled", false));
    }
    await sleep(NATIVE_UPLOAD_WAIT_MS);
    const queried = await queryUpload(session.url);
    if (!queried.ok) {
      if (queried.error.retryable) {
        continue;
      }
      return queried;
    }
    if (queried.data.status === "final" || queried.data.file) {
      return ok(persistFile(snapshot, queried.data.file, queried.data.sizeReceived, false));
    }
    if (queried.data.sizeReceived > last) {
      last = queried.data.sizeReceived;
      snapshot = persistOffset(snapshot, last, true);
      continue;
    }
    break;
  }

  return ok(persistOffset(snapshot, last, false));
}

async function finalizeIfNeeded(
  snapshot: PersistedJob,
): Promise<BasaltResult<{ snapshot: PersistedJob; file: GeminiFile }>> {
  if (!snapshot.upload) {
    return fail(error("UPLOAD", "Missing Gemini upload session"));
  }

  const queried = await queryUpload(snapshot.upload.url);
  if (!queried.ok) {
    return queried;
  }

  const existing = fileFromQuery(queried.data, snapshot);
  if (existing) {
    return ok({
      snapshot: persistFile(snapshot, existing, queried.data.sizeReceived, false),
      file: existing,
    });
  }

  if (queried.data.status === "cancelled") {
    return fail(error("UPLOAD", "Gemini upload session was cancelled"));
  }

  try {
    const response = await fetch(snapshot.upload.url, {
      method: "POST",
      headers: {
        "Content-Length": "0",
        "X-Goog-Upload-Offset": String(queried.data.sizeReceived),
        "X-Goog-Upload-Command": "upload, finalize",
      },
    });
    const body = await response.text();
    const file = extractGeminiFile(body) ?? queried.data.file;
    if (file?.name || file?.uri) {
      return ok({
        snapshot: persistFile(snapshot, file, queried.data.sizeReceived, false),
        file,
      });
    }
    if (!response.ok) {
      return fail(
        error("UPLOAD", `Gemini finalize failed (${response.status})`, response.status >= 500),
      );
    }
    return ok({
      snapshot: persistOffset(snapshot, queried.data.sizeReceived, false),
      file: {},
    });
  } catch (cause) {
    return fail(
      error("UPLOAD", "Could not finalize the Gemini upload", true, { cause: String(cause) }),
    );
  }
}

async function sendChunkWithRetry(input: {
  file: File;
  url: string;
  headers: Record<string, string>;
  offset: number;
  byteSize: number;
  finalize: boolean;
  onOffset: (offset: number) => void;
}): Promise<BasaltResult<{ body: string }>> {
  let last = error("UPLOAD", "Gemini upload failed", true);
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const uploaded = await sendChunk(input);
    if (uploaded.ok) {
      return uploaded;
    }
    last = uploaded.error;
    if (!uploaded.error.retryable || attempt === 4) {
      return uploaded;
    }
    const queried = await queryUpload(input.url);
    if (queried.ok) {
      if (queried.data.status === "final" || queried.data.file) {
        return ok({
          body: JSON.stringify({
            file: {
              name: queried.data.file?.name,
              uri: queried.data.file?.uri,
            },
          }),
        });
      }
      if (queried.data.sizeReceived !== input.offset) {
        return fail(error("UPLOAD", "Gemini upload offset changed; retry from query", true));
      }
    }
    await sleep(400 * 2 ** (attempt - 1));
  }
  return fail(last);
}

async function sendChunk(input: {
  file: File;
  url: string;
  headers: Record<string, string>;
  offset: number;
  byteSize: number;
  finalize: boolean;
  onOffset: (offset: number) => void;
}): Promise<BasaltResult<{ body: string }>> {
  try {
    const task = createUploadTask(
      input.url,
      input.file.uri,
      {
        httpMethod: "POST",
        uploadType: FileSystemUploadType.BINARY_CONTENT,
        sessionType: FileSystemSessionType.FOREGROUND,
        headers: {
          ...input.headers,
          "Content-Length": String(input.byteSize),
          "X-Goog-Upload-Offset": String(input.offset),
          "X-Goog-Upload-Command": input.finalize ? "upload, finalize" : "upload",
        },
      },
      (progress) => {
        if (isAborted()) {
          void task.cancelAsync();
          return;
        }
        const sent = Math.min(input.byteSize, Math.max(0, progress.totalBytesSent));
        input.onOffset(input.offset + sent);
      },
    );

    const result = await task.uploadAsync();
    if (isAborted()) {
      return fail(error("CANCELLED", "Job was cancelled", false));
    }
    if (!result) {
      return fail(error("UPLOAD", "Gemini upload was interrupted", true));
    }

    if (result.status >= 400) {
      return fail(
        error(
          "UPLOAD",
          `Gemini upload failed (${result.status})`,
          result.status === 408 || result.status === 429 || result.status >= 500,
          { status: result.status },
        ),
      );
    }

    return ok({ body: result.body });
  } catch (cause) {
    if (isAborted()) {
      return fail(error("CANCELLED", "Job was cancelled", false));
    }
    return fail(
      error("UPLOAD", "Gemini upload was interrupted", true, { cause: String(cause) }),
    );
  }
}

function payloadFile(
  source: File,
  snapshot: PersistedJob,
  offset: number,
  byteSize: number,
): BasaltResult<{ file: File; temporary: boolean }> {
  if (offset === 0 && byteSize === snapshot.byteSize) {
    return ok({ file: source, temporary: false });
  }

  try {
    const dest = new File(Paths.cache, "basalt-api", `upload-${snapshot.jobId}.part`);
    if (!dest.parentDirectory.exists) {
      dest.parentDirectory.create({ intermediates: true, idempotent: true });
    }
    if (dest.exists) {
      dest.delete();
    }
    dest.create({ intermediates: true, overwrite: true });

    const reader = source.open(FileMode.ReadOnly);
    const writer = dest.open(FileMode.Truncate);
    try {
      reader.offset = offset;
      let left = byteSize;
      while (left > 0) {
        const next = reader.readBytes(Math.min(1024 * 1024, left));
        if (next.byteLength === 0) {
          break;
        }
        writer.writeBytes(next);
        left -= next.byteLength;
      }
    } finally {
      reader.close();
      writer.close();
    }

    if (dest.size !== byteSize) {
      removeQuietly(dest);
      return fail(error("UPLOAD", "Could not prepare the remaining upload bytes"));
    }

    return ok({ file: dest, temporary: true });
  } catch (cause) {
    return fail(
      error("UPLOAD", "Could not read the source file for upload", false, {
        cause: String(cause),
      }),
    );
  }
}

function openSource(fileUri: string, byteSize: number): BasaltResult<File> {
  try {
    const file = new File(fileUri);
    if (!file.exists) {
      return fail(error("NOT_FOUND", "Source file is missing", false, { fileUri }));
    }
    if (file.size !== byteSize) {
      return fail(
        error("INVALID_INPUT", "Source file size no longer matches the job", false, {
          expected: byteSize,
          actual: file.size,
        }),
      );
    }
    return ok(file);
  } catch (cause) {
    return fail(error("UPLOAD", "Could not open the source file", false, { cause: String(cause) }));
  }
}

function fileFromQuery(query: UploadQuery, snapshot: PersistedJob): GeminiFile | undefined {
  if (query.file?.name || query.file?.uri) {
    return query.file;
  }
  if (query.status === "final") {
    if (snapshot.geminiFileName || snapshot.geminiFileUri) {
      return { name: snapshot.geminiFileName, uri: snapshot.geminiFileUri };
    }
  }
  if (query.status === "cancelled") {
    return undefined;
  }
  return undefined;
}

export function extractGeminiFile(body: string): GeminiFile | undefined {
  if (!body.trim()) {
    return undefined;
  }
  try {
    const parsed: unknown = JSON.parse(body);
    if (typeof parsed !== "object" || parsed === null) {
      return undefined;
    }
    const root = parsed as { file?: unknown; name?: unknown; uri?: unknown };
    const file = typeof root.file === "object" && root.file !== null ? root.file : root;
    const value = file as { name?: unknown; uri?: unknown };
    const name = typeof value.name === "string" && value.name.startsWith("files/") ? value.name : undefined;
    const uri = typeof value.uri === "string" && value.uri.length > 0 ? value.uri : undefined;
    if (!name && !uri) {
      return undefined;
    }
    return { name, uri };
  } catch {
    return undefined;
  }
}

const UPLOAD_FLUSH_MS = 1_000;
let lastUploadFlush = 0;

function persistOffset(snapshot: PersistedJob, offset: number, inFlight: boolean): PersistedJob {
  if (!snapshot.upload) {
    return snapshot;
  }
  const next: PersistedJob = {
    ...snapshot,
    upload: {
      ...snapshot.upload,
      offset,
      inFlight,
    },
  };
  const now = Date.now();
  const durable = !inFlight || now - lastUploadFlush >= UPLOAD_FLUSH_MS;
  savePersisted(next, { durable });
  if (durable) {
    lastUploadFlush = now;
  }
  jobChanged();
  return next;
}

function persistFile(
  snapshot: PersistedJob,
  file: GeminiFile | undefined,
  offset: number,
  inFlight: boolean,
): PersistedJob {
  const next: PersistedJob = {
    ...persistOffset(snapshot, offset, inFlight),
    geminiFileName: file?.name ?? snapshot.geminiFileName,
    geminiFileUri: file?.uri ?? snapshot.geminiFileUri,
  };
  savePersisted(next);
  jobChanged();
  return next;
}

function header(headers: Headers, name: string): string | undefined {
  return headers.get(name) ?? undefined;
}

function removeQuietly(file: File) {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Temp slice is best-effort.
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
