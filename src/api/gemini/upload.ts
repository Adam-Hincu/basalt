import { File, FileMode, Paths, UploadType } from "expo-file-system";

import { hasEnoughDiskSpace } from "@/api/files";

import {
  apiFetch,
  cancelledError,
  delay,
  isAbortError,
  readApiJson,
  throwIfAborted,
  withRetries,
} from "./client";
import { MediaGenerationError } from "./errors";
import type { GenerationJob } from "./job";
import { patchJob } from "./job";
import type { GenerateWithMediaInput } from "./types";

const QUERY_POLL_MS = 2_000;
const NATIVE_STALL_MS = 8_000;
const NATIVE_ZERO_STALL_MS = 25_000;
const NATIVE_WAIT_MS = 15 * 60_000;
const COPY_CHUNK_BYTES = 1024 * 1024;
const DISK_MARGIN_BYTES = 8 * 1024 * 1024;

export type GeminiUploadedFile = {
  name: string;
  uri: string;
  mimeType: string;
};

type UploadSession = {
  uploadUrl: string;
  ticket: string;
  expiresAt?: number;
  mimeType: string;
  sizeBytes: number;
};

type GeminiFilePayload = {
  file?: { name?: string; uri?: string; mimeType?: string; state?: string };
  name?: string;
  uri?: string;
  mimeType?: string;
};

type UploadSessionQuery = {
  status: "active" | "final" | "cancelled" | "unknown";
  bytesReceived: number;
  file?: GeminiUploadedFile;
};

function header(
  headers: Headers | Record<string, string>,
  name: string,
): string | undefined {
  const target = name.toLowerCase();
  if (headers instanceof Headers) {
    return headers.get(name) ?? headers.get(target) ?? undefined;
  }
  for (const [key, value] of Object.entries(headers)) {
    if (key.toLowerCase() === target) {
      return value;
    }
  }
  return undefined;
}

function parseUploadedFile(
  payload: GeminiFilePayload,
  fallbackMime: string,
): GeminiUploadedFile | undefined {
  const file = payload.file ?? payload;
  if (!file.name || !file.uri) {
    return undefined;
  }
  return {
    name: file.name,
    uri: file.uri,
    mimeType: file.mimeType || fallbackMime,
  };
}

export async function createUploadSession(input: {
  mimeType: string;
  sizeBytes: number;
  displayName: string;
  signal?: AbortSignal;
}): Promise<UploadSession> {
  return withRetries(
    async () => {
      const response = await apiFetch("/api/upload-session", {
        method: "POST",
        timeoutMs: 30_000,
        signal: input.signal,
        body: JSON.stringify({
          mimeType: input.mimeType,
          sizeBytes: input.sizeBytes,
          displayName: input.displayName,
        }),
      });
      return readApiJson<UploadSession>(response);
    },
    {
      attempts: 4,
      delayMs: 1_000,
      signal: input.signal,
    },
  );
}

export async function ensureTicket(
  job: GenerationJob,
  signal?: AbortSignal,
): Promise<GenerationJob> {
  if (job.ticket && (job.ticketExpiresAt ?? Infinity) - Date.now() > 60_000) {
    return job;
  }

  const session = await createUploadSession({
    mimeType: job.mimeType,
    sizeBytes: job.sizeBytes,
    displayName: job.displayName,
    signal,
  });

  return patchJob(job, {
    ticket: session.ticket,
    ticketExpiresAt: session.expiresAt,
    // Keep the existing Gemini upload URL if bytes may already be there.
    uploadUrl: job.uploadUrl ?? session.uploadUrl,
  });
}

async function queryUploadSession(
  uploadUrl: string,
  mimeType: string,
  signal?: AbortSignal,
): Promise<UploadSessionQuery> {
  throwIfAborted(signal);
  let response: Response;
  try {
    response = await fetch(uploadUrl, {
      method: "POST",
      signal,
      headers: {
        "X-Goog-Upload-Command": "query",
        "Content-Length": "0",
      },
    });
  } catch (error) {
    if (isAbortError(error, signal)) {
      throw cancelledError(error);
    }
    throw new MediaGenerationError("network", "Could not query the upload session", {
      cause: error,
      retryable: true,
    });
  }

  if (response.status === 404 || response.status === 410) {
    return { status: "cancelled", bytesReceived: 0 };
  }

  const statusRaw = (header(response.headers, "x-goog-upload-status") ?? "").toLowerCase();
  const receivedRaw = header(response.headers, "x-goog-upload-size-received");
  const bytesReceived = Number.parseInt(receivedRaw ?? "0", 10);
  const body = await response.text();

  let parsed: GeminiFilePayload = {};
  if (body) {
    try {
      parsed = JSON.parse(body) as GeminiFilePayload;
    } catch {
      parsed = {};
    }
  }

  const file = parseUploadedFile(parsed, mimeType);
  if (statusRaw === "final" || file) {
    return {
      status: "final",
      bytesReceived: Number.isFinite(bytesReceived) ? bytesReceived : 0,
      file,
    };
  }
  if (statusRaw === "cancelled") {
    return { status: "cancelled", bytesReceived: 0 };
  }
  if (!response.ok && response.status !== 308) {
    throw new MediaGenerationError(
      "upload_failed",
      "Could not query the Gemini upload session",
      { status: response.status, retryable: response.status >= 500 },
    );
  }

  return {
    status: "active",
    bytesReceived: Number.isFinite(bytesReceived) ? bytesReceived : 0,
    file,
  };
}

async function writeSlice(input: {
  sourceUri: string;
  offset: number;
  sizeBytes: number;
  destination: File;
}): Promise<void> {
  const remaining = input.sizeBytes - input.offset;
  if (remaining < 0) {
    throw new MediaGenerationError("upload_failed", "Upload offset is past the end of the file");
  }
  if (!hasEnoughDiskSpace(remaining + DISK_MARGIN_BYTES)) {
    throw new MediaGenerationError(
      "file_too_large",
      "Not enough storage to resume the upload",
    );
  }

  if (input.destination.exists) {
    input.destination.delete();
  }
  input.destination.create();

  if (remaining === 0) {
    return;
  }

  const source = new File(input.sourceUri).open(FileMode.ReadOnly);
  const output = input.destination.open(FileMode.WriteOnly);
  try {
    source.offset = input.offset;
    let left = remaining;
    while (left > 0) {
      const chunk = source.readBytes(Math.min(COPY_CHUNK_BYTES, left));
      if (chunk.byteLength === 0) {
        break;
      }
      output.writeBytes(chunk);
      left -= chunk.byteLength;
    }
  } finally {
    source.close();
    output.close();
  }
}

async function uploadFileBytes(input: {
  file: File;
  uploadUrl: string;
  mimeType: string;
  offset: number;
  totalBytes: number;
  signal?: AbortSignal;
  onProgress?: GenerateWithMediaInput["onProgress"];
}): Promise<{ status: number; body: string; headers: Record<string, string> }> {
  const command =
    input.offset + (input.file.size || 0) >= input.totalBytes
      ? "upload, finalize"
      : "upload";

  const task = input.file.createUploadTask(input.uploadUrl, {
    httpMethod: "POST",
    uploadType: UploadType.BINARY_CONTENT,
    // iOS URLSession background transfer: nsurlsessiond keeps sending after
    // suspend/terminate. JS listeners only live while this runtime is alive.
    sessionType: "background",
    mimeType: input.mimeType,
    signal: input.signal,
    headers: {
      "Content-Type": input.mimeType,
      "X-Goog-Upload-Command": command,
      "X-Goog-Upload-Offset": String(input.offset),
      "X-Goog-Upload-Protocol": "resumable",
    },
    onProgress: input.onProgress
      ? (progress) =>
          input.onProgress?.({
            bytesSent: input.offset + progress.bytesSent,
            totalBytes:
              progress.totalBytes > 0
                ? input.offset + progress.totalBytes
                : input.totalBytes,
          })
      : undefined,
  });

  try {
    const result = await task.uploadAsync();
    task.release();
    return result;
  } catch (error) {
    if (isAbortError(error, input.signal)) {
      try {
        task.cancel();
      } catch {
        // ignore
      }
      task.release();
      throw cancelledError(error);
    }
    // Do not release: iOS may still be sending this background URLSession.
    throw error;
  }
}

function readUploadResult(
  result: { status: number; body: string },
  mimeType: string,
): GeminiUploadedFile {
  if (result.status < 200 || result.status >= 300) {
    throw new MediaGenerationError(
      "upload_failed",
      "Gemini rejected the media upload",
      { status: result.status, retryable: result.status >= 500 },
    );
  }

  let parsed: GeminiFilePayload;
  try {
    parsed = JSON.parse(result.body) as GeminiFilePayload;
  } catch {
    throw new MediaGenerationError(
      "upload_failed",
      "Gemini returned an invalid upload response",
      { retryable: true },
    );
  }

  const uploaded = parseUploadedFile(parsed, mimeType);
  if (!uploaded) {
    throw new MediaGenerationError(
      "upload_failed",
      "Gemini did not return a file reference",
      { retryable: true },
    );
  }
  return uploaded;
}

async function recoverFromSession(input: {
  job: GenerationJob;
  uploadUrl: string;
  waitForNative: boolean;
  signal?: AbortSignal;
  onProgress?: GenerateWithMediaInput["onProgress"];
}): Promise<GeminiUploadedFile | { resumeFrom: number } | { restart: true }> {
  const deadline = Date.now() + (input.waitForNative ? NATIVE_WAIT_MS : 0);
  let lastBytes = -1;
  let lastChange = Date.now();
  let queryFailures = 0;

  while (true) {
    throwIfAborted(input.signal);

    let query: UploadSessionQuery;
    try {
      query = await queryUploadSession(input.uploadUrl, input.job.mimeType, input.signal);
      queryFailures = 0;
    } catch (error) {
      if (isAbortError(error, input.signal)) {
        throw cancelledError(error);
      }
      if (error instanceof MediaGenerationError && !error.retryable) {
        return { restart: true };
      }
      queryFailures += 1;
      if (!input.waitForNative || queryFailures >= 8) {
        throw error instanceof MediaGenerationError
          ? error
          : new MediaGenerationError("network", "Could not query the upload session", {
              cause: error,
              retryable: true,
            });
      }
      await delay(QUERY_POLL_MS, input.signal);
      continue;
    }

    if (query.status === "final") {
      if (query.file) {
        return query.file;
      }
      return { restart: true };
    }
    if (query.status === "cancelled") {
      return { restart: true };
    }

    if (query.bytesReceived !== lastBytes) {
      lastBytes = query.bytesReceived;
      lastChange = Date.now();
      patchJob(input.job, { bytesSent: query.bytesReceived });
      input.onProgress?.({
        bytesSent: query.bytesReceived,
        totalBytes: input.job.sizeBytes,
      });
    }

    if (query.bytesReceived >= input.job.sizeBytes) {
      return { resumeFrom: input.job.sizeBytes };
    }

    const stallMs =
      query.bytesReceived > 0 ? NATIVE_STALL_MS : NATIVE_ZERO_STALL_MS;
    const stalled = Date.now() - lastChange >= stallMs;
    const timedOut = Date.now() >= deadline;
    if (!input.waitForNative || stalled || timedOut) {
      if (query.bytesReceived <= 0) {
        return { restart: true };
      }
      return { resumeFrom: query.bytesReceived };
    }

    await delay(QUERY_POLL_MS, input.signal);
  }
}

async function uploadFromOffset(input: {
  job: GenerationJob;
  uploadUrl: string;
  offset: number;
  signal?: AbortSignal;
  onProgress?: GenerateWithMediaInput["onProgress"];
}): Promise<GeminiUploadedFile> {
  const source = new File(input.job.localUri);
  if (!source.exists) {
    throw new MediaGenerationError("validation", "File is missing");
  }

  let slice: File | undefined;
  const file =
    input.offset <= 0
      ? source
      : (() => {
          slice = new File(Paths.cache, `basalt-upload-${input.job.id}.bin`);
          return slice;
        })();

  try {
    if (slice) {
      await writeSlice({
        sourceUri: input.job.localUri,
        offset: input.offset,
        sizeBytes: input.job.sizeBytes,
        destination: slice,
      });
    }

    const result = await uploadFileBytes({
      file,
      uploadUrl: input.uploadUrl,
      mimeType: input.job.mimeType,
      offset: Math.max(0, input.offset),
      totalBytes: input.job.sizeBytes,
      signal: input.signal,
      onProgress: input.onProgress,
    });
    return readUploadResult(result, input.job.mimeType);
  } finally {
    if (slice?.exists) {
      try {
        slice.delete();
      } catch {
        // ignore
      }
    }
  }
}

/**
 * Upload local media to Gemini using an iOS background URLSession.
 * If JS is killed, the native transfer can still finish; on the next run we
 * query Gemini and resume only the remaining bytes.
 */
export async function uploadMediaToGemini(input: {
  job: GenerationJob;
  recoverExisting: boolean;
  signal?: AbortSignal;
  onProgress?: GenerateWithMediaInput["onProgress"];
}): Promise<{ job: GenerationJob; uploaded: GeminiUploadedFile }> {
  let job = input.job;
  const source = new File(job.localUri);
  if (!source.exists) {
    throw new MediaGenerationError("validation", "File is missing");
  }

  if (!job.uploadUrl || !job.ticket) {
    const session = await createUploadSession({
      mimeType: job.mimeType,
      sizeBytes: job.sizeBytes,
      displayName: job.displayName,
      signal: input.signal,
    });
    job = patchJob(job, {
      phase: "uploading",
      uploadUrl: session.uploadUrl,
      ticket: session.ticket,
      ticketExpiresAt: session.expiresAt,
    });
  } else {
    job = patchJob(job, { phase: "uploading" });
  }

  const uploadUrl = job.uploadUrl;
  if (!uploadUrl) {
    throw new MediaGenerationError("upload_failed", "Upload session is missing");
  }

  let offset = 0;
  if (input.recoverExisting) {
    const recovered = await recoverFromSession({
      job,
      uploadUrl,
      waitForNative: true,
      signal: input.signal,
      onProgress: input.onProgress,
    });
    if ("name" in recovered) {
      job = patchJob(job, {
        phase: "uploaded",
        geminiFileName: recovered.name,
        geminiFileUri: recovered.uri,
        bytesSent: job.sizeBytes,
      });
      return { job, uploaded: recovered };
    }
    if ("restart" in recovered) {
      const session = await createUploadSession({
        mimeType: job.mimeType,
        sizeBytes: job.sizeBytes,
        displayName: job.displayName,
        signal: input.signal,
      });
      job = patchJob(job, {
        uploadUrl: session.uploadUrl,
        ticket: session.ticket,
        ticketExpiresAt: session.expiresAt,
        bytesSent: 0,
      });
      offset = 0;
    } else {
      offset = recovered.resumeFrom;
    }
  }

  let lastError: unknown;
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    throwIfAborted(input.signal);
    if (
      offset > 0 &&
      !hasEnoughDiskSpace(job.sizeBytes - offset + DISK_MARGIN_BYTES)
    ) {
      const session = await createUploadSession({
        mimeType: job.mimeType,
        sizeBytes: job.sizeBytes,
        displayName: job.displayName,
        signal: input.signal,
      });
      job = patchJob(job, {
        uploadUrl: session.uploadUrl,
        ticket: session.ticket,
        ticketExpiresAt: session.expiresAt,
        bytesSent: 0,
      });
      offset = 0;
    }
    const currentUrl = job.uploadUrl ?? uploadUrl;

    try {
      const uploaded = await uploadFromOffset({
        job,
        uploadUrl: currentUrl,
        offset,
        signal: input.signal,
        onProgress: input.onProgress,
      });
      job = patchJob(job, {
        phase: "uploaded",
        geminiFileName: uploaded.name,
        geminiFileUri: uploaded.uri,
        bytesSent: job.sizeBytes,
      });
      return { job, uploaded };
    } catch (error) {
      lastError = error;
      if (isAbortError(error, input.signal)) {
        throw cancelledError(error);
      }

      const recovered = await recoverFromSession({
        job,
        uploadUrl: currentUrl,
        waitForNative: attempt === 1,
        signal: input.signal,
        onProgress: input.onProgress,
      });
      if ("name" in recovered) {
        job = patchJob(job, {
          phase: "uploaded",
          geminiFileName: recovered.name,
          geminiFileUri: recovered.uri,
          bytesSent: job.sizeBytes,
        });
        return { job, uploaded: recovered };
      }
      if ("restart" in recovered) {
        const session = await createUploadSession({
          mimeType: job.mimeType,
          sizeBytes: job.sizeBytes,
          displayName: job.displayName,
          signal: input.signal,
        });
        job = patchJob(job, {
          uploadUrl: session.uploadUrl,
          ticket: session.ticket,
          ticketExpiresAt: session.expiresAt,
          bytesSent: 0,
        });
        offset = 0;
        continue;
      }

      offset = recovered.resumeFrom;
      await delay(1_000 * attempt, input.signal);
    }
  }

  if (lastError instanceof MediaGenerationError) {
    throw lastError;
  }
  throw new MediaGenerationError("upload_failed", "The media upload failed", {
    cause: lastError,
    retryable: true,
  });
}
