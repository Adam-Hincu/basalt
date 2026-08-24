import { File, Paths, UploadType } from "expo-file-system";
import { AppState, type AppStateStatus } from "react-native";

import { MediaGenerationError } from "./errors";
import type {
  GenerateWithMediaInput,
  GenerateWithMediaResult,
  MediaInput,
} from "./types";

const MIME_ALIASES: Record<string, string> = {
  "audio/m4a": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
  "audio/mp3": "audio/mpeg",
};

const EXTENSION_MIME: Record<string, string> = {
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".gif": "image/gif",
};

const MARKER = new File(Paths.cache, "basalt-media-generation.json");

type UploadSession = {
  uploadUrl: string;
  ticket: string;
  mimeType: string;
  sizeBytes: number;
};

type GeminiUploadedFile = {
  name: string;
  uri: string;
  mimeType: string;
};

type ApiErrorBody = {
  error?: { code?: string; message?: string };
};

function apiUrl(): string {
  const base = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!base) {
    throw new MediaGenerationError(
      "misconfigured",
      "EXPO_PUBLIC_API_URL is not set",
    );
  }
  return base;
}

function apiKey(): string {
  const key = process.env.EXPO_PUBLIC_API_KEY?.trim();
  if (!key) {
    throw new MediaGenerationError(
      "misconfigured",
      "EXPO_PUBLIC_API_KEY is not set",
    );
  }
  return key;
}

function resolveMedia(file: string | MediaInput): {
  uri: string;
  mimeType: string;
  sizeBytes: number;
  name: string;
} {
  const input = typeof file === "string" ? { uri: file } : file;
  const disk = new File(input.uri);
  if (!disk.exists) {
    throw new MediaGenerationError("validation", "File is missing");
  }

  const sizeBytes = input.sizeBytes ?? disk.size;
  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0) {
    throw new MediaGenerationError("file_too_large", "File is empty");
  }

  const extension = `.${disk.extension.replace(/^\./, "").toLowerCase()}`;
  const rawMime = input.mimeType || disk.type || EXTENSION_MIME[extension] || "";
  const mimeType = MIME_ALIASES[rawMime.toLowerCase()] ?? rawMime.toLowerCase();
  if (!mimeType) {
    throw new MediaGenerationError(
      "unsupported_media_type",
      "Could not determine the file type",
    );
  }

  return {
    uri: disk.uri,
    mimeType,
    sizeBytes,
    name: input.name || disk.name || "basalt-media",
  };
}

function writeMarker(state: "in_progress" | "interrupted"): void {
  try {
    if (!MARKER.exists) {
      MARKER.create();
    }
    MARKER.write(JSON.stringify({ state, at: Date.now() }));
  } catch {
    // Best-effort only — interruption can still be detected from the live upload error.
  }
}

function clearMarker(): void {
  try {
    if (MARKER.exists) {
      MARKER.delete();
    }
  } catch {
    // ignore
  }
}

function readMarkerState(): "in_progress" | "interrupted" | null {
  try {
    if (!MARKER.exists) {
      return null;
    }
    const parsed = JSON.parse(MARKER.textSync()) as { state?: string };
    if (parsed.state === "in_progress" || parsed.state === "interrupted") {
      return parsed.state;
    }
    return null;
  } catch {
    return null;
  }
}

/** True when a previous upload was killed before JS could finish. */
export function consumeInterruptedUpload(): boolean {
  const state = readMarkerState();
  if (state === "in_progress" || state === "interrupted") {
    clearMarker();
    return true;
  }
  return false;
}

async function apiFetch(
  path: string,
  init: RequestInit & { timeoutMs: number },
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), init.timeoutMs);
  const onAbort = () => controller.abort();
  init.signal?.addEventListener("abort", onAbort, { once: true });

  try {
    return await fetch(`${apiUrl()}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        authorization: `Bearer ${apiKey()}`,
        "content-type": "application/json",
        ...Object.fromEntries(new Headers(init.headers)),
      },
    });
  } catch (error) {
    if (controller.signal.aborted && init.signal?.aborted) {
      throw new MediaGenerationError("upload_interrupted", "Request was cancelled", {
        cause: error,
        retryable: true,
      });
    }
    if (controller.signal.aborted) {
      throw new MediaGenerationError("timeout", "The request timed out", {
        cause: error,
        retryable: true,
      });
    }
    throw new MediaGenerationError("network", "Could not reach the API", {
      cause: error,
      retryable: true,
    });
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", onAbort);
  }
}

async function readApiJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let parsed: T & ApiErrorBody;
  try {
    parsed = (text ? JSON.parse(text) : {}) as T & ApiErrorBody;
  } catch {
    throw new MediaGenerationError(
      "inference_failed",
      "The API returned an invalid response",
      { status: response.status },
    );
  }

  if (!response.ok && response.status !== 202) {
    const code = parsed.error?.code ?? "inference_failed";
    throw new MediaGenerationError(
      code,
      parsed.error?.message ?? "The API request failed",
      {
        status: response.status,
        retryable: response.status === 429 || response.status >= 500,
      },
    );
  }

  return parsed;
}

async function createUploadSession(input: {
  mimeType: string;
  sizeBytes: number;
  displayName: string;
  signal?: AbortSignal;
}): Promise<UploadSession> {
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
}

function isInterrupted(error: unknown, appState: AppStateStatus): boolean {
  if (error instanceof MediaGenerationError && error.code === "upload_interrupted") {
    return true;
  }
  const message = error instanceof Error ? error.message : String(error);
  if (/aborterror|cancelled|canceled/i.test(message)) {
    return true;
  }
  return appState !== "active";
}

async function uploadDirectToGemini(input: {
  uri: string;
  uploadUrl: string;
  mimeType: string;
  sizeBytes: number;
  signal?: AbortSignal;
  onProgress?: GenerateWithMediaInput["onProgress"];
}): Promise<GeminiUploadedFile> {
  let appState: AppStateStatus = AppState.currentState;
  const subscription = AppState.addEventListener("change", (next) => {
    appState = next;
  });

  const file = new File(input.uri);
  const task = file.createUploadTask(input.uploadUrl, {
    httpMethod: "POST",
    uploadType: UploadType.BINARY_CONTENT,
    sessionType: "background",
    mimeType: input.mimeType,
    signal: input.signal,
    headers: {
      "Content-Type": input.mimeType,
      "X-Goog-Upload-Command": "upload, finalize",
      "X-Goog-Upload-Offset": "0",
    },
    onProgress: input.onProgress
      ? (progress) =>
          input.onProgress?.({
            bytesSent: progress.bytesSent,
            totalBytes: progress.totalBytes > 0 ? progress.totalBytes : input.sizeBytes,
          })
      : undefined,
  });

  writeMarker("in_progress");

  try {
    const result = await task.uploadAsync();
    if (result.status < 200 || result.status >= 300) {
      throw new MediaGenerationError(
        "upload_failed",
        "Gemini rejected the media upload",
        { status: result.status },
      );
    }

    let parsed: { file?: { name?: string; uri?: string; mimeType?: string } };
    try {
      parsed = JSON.parse(result.body) as typeof parsed;
    } catch {
      throw new MediaGenerationError(
        "upload_failed",
        "Gemini returned an invalid upload response",
      );
    }

    const uploaded = parsed.file;
    if (!uploaded?.name || !uploaded.uri) {
      throw new MediaGenerationError(
        "upload_failed",
        "Gemini did not return a file reference",
      );
    }

    return {
      name: uploaded.name,
      uri: uploaded.uri,
      mimeType: uploaded.mimeType || input.mimeType,
    };
  } catch (error) {
    if (isInterrupted(error, appState) || input.signal?.aborted) {
      writeMarker("interrupted");
      throw new MediaGenerationError(
        "upload_interrupted",
        "The upload was interrupted and needs to be retried",
        { cause: error, retryable: true },
      );
    }
    if (error instanceof MediaGenerationError) {
      throw error;
    }
    throw new MediaGenerationError("upload_failed", "The media upload failed", {
      cause: error,
    });
  } finally {
    subscription.remove();
    task.release();
  }
}

async function infer(input: {
  ticket: string;
  fileName: string;
  fileUri: string;
  mimeType: string;
  prompt?: string;
  signal?: AbortSignal;
}): Promise<GenerateWithMediaResult> {
  const maxAttempts = 40;
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const response = await apiFetch("/api/generate", {
      method: "POST",
      timeoutMs: 280_000,
      signal: input.signal,
      body: JSON.stringify({
        ticket: input.ticket,
        fileName: input.fileName,
        fileUri: input.fileUri,
        mimeType: input.mimeType,
        prompt: input.prompt,
      }),
    });

    if (response.status === 202) {
      await delay(2_000, input.signal);
      continue;
    }

    const payload = await readApiJson<GenerateWithMediaResult>(response);
    if (!payload.text) {
      throw new MediaGenerationError(
        "inference_failed",
        "Gemini returned an empty response",
      );
    }
    return payload;
  }

  throw new MediaGenerationError(
    "timeout",
    "Gemini is still processing the file",
    { retryable: true },
  );
}

async function cleanup(input: {
  ticket: string;
  fileName: string;
  mimeType: string;
}): Promise<void> {
  try {
    await apiFetch("/api/cleanup", {
      method: "POST",
      timeoutMs: 20_000,
      body: JSON.stringify({
        ticket: input.ticket,
        fileName: input.fileName,
        mimeType: input.mimeType,
      }),
    });
  } catch {
    // Generate already tries to delete. Cleanup failures must not mask the original error.
  }
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(
        new MediaGenerationError("upload_interrupted", "Request was cancelled", {
          retryable: true,
        }),
      );
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Input a local media file; output Gemini's response.
 * Upload-session creation, direct Gemini upload, processing, inference, and cleanup stay inside this helper.
 */
export async function generateWithMedia(
  input: GenerateWithMediaInput,
): Promise<GenerateWithMediaResult> {
  const media = resolveMedia(input.file);
  let uploaded: GeminiUploadedFile | undefined;
  let ticket: string | undefined;
  let finished = false;

  try {
    const session = await createUploadSession({
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
      displayName: media.name,
      signal: input.signal,
    });
    ticket = session.ticket;

    uploaded = await uploadDirectToGemini({
      uri: media.uri,
      uploadUrl: session.uploadUrl,
      mimeType: session.mimeType,
      sizeBytes: session.sizeBytes,
      signal: input.signal,
      onProgress: input.onProgress,
    });

    const result = await infer({
      ticket: session.ticket,
      fileName: uploaded.name,
      fileUri: uploaded.uri,
      mimeType: uploaded.mimeType,
      prompt: input.prompt,
      signal: input.signal,
    });

    finished = true;
    clearMarker();
    return result;
  } finally {
    if (!finished && uploaded && ticket) {
      await cleanup({
        ticket,
        fileName: uploaded.name,
        mimeType: uploaded.mimeType,
      });
    }
  }
}
