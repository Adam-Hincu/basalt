import { Directory, File, FileMode, Paths, UploadType } from "expo-file-system";

import { QUERY_STALL_MS, QUERY_WAIT_CAP_MS } from "./config";
import { fail, fromUnknown, ok } from "./error";
import { asString, isRecord } from "./http";
import type { JobResult, JobUploadSession } from "./types";

export type UploadProgress = {
  bytesSent: number;
  totalBytes: number;
};

type GeminiStatus = "active" | "final" | "cancelled";

type GeminiQuery = {
  status: GeminiStatus | null;
  received: number;
  fileId: string | null;
};

const COPY_BLOCK = 1024 * 1024;

export async function uploadToGemini(input: {
  fileUri: string;
  byteSize: number;
  session: JobUploadSession;
  mimeType: string;
  onProgress?: (progress: UploadProgress) => void;
}): Promise<JobResult<string>> {
  const started = Date.now();

  while (Date.now() - started < QUERY_WAIT_CAP_MS + 5_000) {
    const queried = await querySession(input.session.url);
    if (!queried.ok) {
      return queried;
    }

    if (queried.data.status === "cancelled") {
      return fail({
        code: "upload-expired",
        message: "Gemini upload session was cancelled",
      });
    }

    if (queried.data.status === "final" || queried.data.fileId) {
      if (queried.data.fileId) {
        return ok(queried.data.fileId);
      }
      return fail({
        code: "server",
        message: "Gemini finalized the upload but did not return files/…",
      });
    }

    if (queried.data.status === "active" && queried.data.received > 0) {
      const received = queried.data.received;
      await sleep(QUERY_STALL_MS);
      const again = await querySession(input.session.url);
      if (!again.ok) {
        return again;
      }
      if (again.data.fileId) {
        return ok(again.data.fileId);
      }
      if (again.data.status === "final") {
        return again.data.fileId
          ? ok(again.data.fileId)
          : fail({
              code: "server",
              message: "Gemini finalized the upload but did not return files/…",
            });
      }
      if (again.data.received > received) {
        if (Date.now() - started < QUERY_WAIT_CAP_MS) {
          continue;
        }
      }
      return sendBytes({
        fileUri: input.fileUri,
        byteSize: input.byteSize,
        session: input.session,
        mimeType: input.mimeType,
        offset: again.data.received,
        onProgress: input.onProgress,
      });
    }

    return sendBytes({
      fileUri: input.fileUri,
      byteSize: input.byteSize,
      session: input.session,
      mimeType: input.mimeType,
      offset: queried.data.received,
      onProgress: input.onProgress,
    });
  }

  return fail({
    code: "timeout",
    message: "Timed out waiting for the Gemini upload session",
  });
}

async function sendBytes(input: {
  fileUri: string;
  byteSize: number;
  session: JobUploadSession;
  mimeType: string;
  offset: number;
  onProgress?: (progress: UploadProgress) => void;
}): Promise<JobResult<string>> {
  const remaining = input.byteSize - input.offset;
  if (remaining <= 0) {
    const queried = await querySession(input.session.url);
    if (!queried.ok) {
      return queried;
    }
    if (queried.data.fileId) {
      return ok(queried.data.fileId);
    }
    return fail({
      code: "server",
      message: "Gemini reports the file is fully received but has no files/… id",
    });
  }

  let sourceUri = input.fileUri;
  let cleanup: File | null = null;

  if (input.offset > 0) {
    const remainder = remainderFile(input.fileUri, input.offset);
    const copied = writeRemainder(input.fileUri, input.offset, remainder);
    if (!copied.ok) {
      return copied;
    }
    sourceUri = remainder.uri;
    cleanup = remainder;
  }

  try {
    const file = new File(sourceUri);
    if (!file.exists) {
      return fail({
        code: "not-found",
        message: `Upload source is missing at '${sourceUri}'`,
      });
    }

    const headers = {
      ...input.session.headers,
      "X-Goog-Upload-Command": "upload, finalize",
      "X-Goog-Upload-Offset": String(input.offset),
    };

    const task = file.createUploadTask(input.session.url, {
      httpMethod: "POST",
      uploadType: UploadType.BINARY_CONTENT,
      sessionType: "background",
      mimeType: input.mimeType,
      headers,
      onProgress: ({ bytesSent, totalBytes }) => {
        input.onProgress?.({
          bytesSent: input.offset + bytesSent,
          totalBytes: input.byteSize || input.offset + totalBytes,
        });
      },
    });

    const result = await task.uploadAsync();
    if (!result) {
      return recoverAfterDisconnect(input.session.url);
    }

    const fileId =
      parseFileId(result.body) ?? headerValue(result.headers, "x-goog-file-name");
    if (fileId) {
      return ok(fileId);
    }

    if (result.status >= 200 && result.status < 300) {
      const queried = await querySession(input.session.url);
      if (queried.ok && queried.data.fileId) {
        return ok(queried.data.fileId);
      }
      return fail({
        code: "server",
        message: "Gemini upload succeeded but the response had no files/… name",
        http: result.status,
      });
    }

    if (result.status >= 400) {
      return fail({
        code: result.status === 404 || result.status === 410 ? "upload-expired" : "server",
        message: result.body.trim() || `Gemini upload failed (${result.status})`,
        http: result.status,
      });
    }

    return recoverAfterDisconnect(input.session.url);
  } catch (cause) {
    const recovered = await recoverAfterDisconnect(input.session.url);
    if (recovered.ok) {
      return recovered;
    }
    return fail(fromUnknown(cause, "network"));
  } finally {
    try {
      if (cleanup?.exists) {
        cleanup.delete();
      }
    } catch {
      // Best-effort cleanup of the remainder slice.
    }
  }
}

async function recoverAfterDisconnect(url: string): Promise<JobResult<string>> {
  const queried = await querySession(url);
  if (!queried.ok) {
    return queried;
  }
  if (queried.data.fileId) {
    return ok(queried.data.fileId);
  }
  return fail({
    code: "network",
    message: "Upload interrupted before Gemini returned a file id",
  });
}

async function querySession(url: string): Promise<JobResult<GeminiQuery>> {
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "X-Goog-Upload-Command": "query",
      },
    });
    const raw = await response.text();
    const headers = headerMap(response.headers);
    const status = normalizeStatus(headerValue(headers, "x-goog-upload-status"));
    const received = Number(headerValue(headers, "x-goog-upload-size-received") ?? "0");
    const fileId = parseFileId(raw);

    if (response.status === 404 || response.status === 410) {
      return fail({
        code: "upload-expired",
        message: "Gemini upload session expired",
        http: response.status,
      });
    }

    if (!response.ok && response.status !== 308) {
      return fail({
        code: "server",
        message: raw.trim() || `Gemini upload query failed (${response.status})`,
        http: response.status,
      });
    }

    return ok({
      status,
      received: Number.isFinite(received) ? received : 0,
      fileId,
    });
  } catch (cause) {
    return fail(fromUnknown(cause, "network"));
  }
}

export function parseUploadSession(json: unknown): JobUploadSession | null {
  if (!isRecord(json)) {
    return null;
  }
  const upload = isRecord(json.upload) ? json.upload : json;
  const url =
    asString(upload.url) ??
    asString(upload.uploadUrl) ??
    asString(upload.upload_url);
  if (!url) {
    return null;
  }
  return {
    url,
    headers: normalizeHeaders(upload.headers),
  };
}

export function parseFileId(raw: string): string | null {
  if (!raw || raw.trim().length === 0) {
    return null;
  }
  try {
    const json = JSON.parse(raw) as unknown;
    if (isRecord(json)) {
      const direct = asFileName(json.name) ?? asFileName(json.fileId) ?? asFileName(json.file_id);
      if (direct) {
        return direct;
      }
      if (isRecord(json.file)) {
        return asFileName(json.file.name) ?? asFileName(json.file.uri);
      }
    }
  } catch {
    // Fall through to regex.
  }
  const match = raw.match(/files\/[A-Za-z0-9_-]+/);
  return match ? match[0] : null;
}

function asFileName(value: unknown): string | null {
  if (typeof value !== "string" || value.length === 0) {
    return null;
  }
  if (value.startsWith("files/")) {
    return value;
  }
  const match = value.match(/files\/[A-Za-z0-9_-]+/);
  return match ? match[0] : null;
}

function writeRemainder(sourceUri: string, offset: number, dest: File): JobResult<File> {
  const source = new File(sourceUri);
  if (!source.exists) {
    return fail({
      code: "not-found",
      message: `Upload source is missing at '${sourceUri}'`,
    });
  }

  let reader: ReturnType<File["open"]> | null = null;
  let writer: ReturnType<File["open"]> | null = null;
  try {
    if (dest.exists) {
      dest.delete();
    }
    dest.create({ intermediates: true, overwrite: true });
    reader = source.open(FileMode.ReadOnly);
    writer = dest.open(FileMode.Truncate);
    reader.offset = offset;
    while (true) {
      const size = reader.size ?? 0;
      const at = reader.offset ?? 0;
      const remaining = size - at;
      if (remaining <= 0) {
        break;
      }
      const chunk = reader.readBytes(Math.min(COPY_BLOCK, remaining));
      if (chunk.byteLength === 0) {
        break;
      }
      writer.writeBytes(chunk);
    }
    return ok(dest);
  } catch (cause) {
    return fail(fromUnknown(cause, "io"));
  } finally {
    try {
      reader?.close();
    } catch {
      // ignore
    }
    try {
      writer?.close();
    } catch {
      // ignore
    }
  }
}

function remainderFile(sourceUri: string, offset: number): File {
  const directory = new Directory(Paths.cache, "basalt", "uploads");
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  const safe = sourceUri.replace(/[^A-Za-z0-9]+/g, "").slice(-24);
  return new File(directory, `${safe}-${offset}.bin`);
}

function normalizeHeaders(value: unknown): Record<string, string> {
  if (!isRecord(value)) {
    return {};
  }
  const headers: Record<string, string> = {};
  for (const [key, next] of Object.entries(value)) {
    if (typeof next === "string") {
      headers[key] = next;
    }
  }
  return headers;
}

function headerMap(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

function headerValue(
  headers: Record<string, string> | undefined,
  name: string,
): string | undefined {
  if (!headers) {
    return undefined;
  }
  const target = name.toLowerCase();
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

function normalizeStatus(value: string | undefined): GeminiStatus | null {
  if (value === "active" || value === "final" || value === "cancelled") {
    return value;
  }
  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
