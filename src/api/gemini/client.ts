import { File, Paths, UploadType } from "expo-file-system";

import { MediaGenerationError } from "./errors";

type ApiErrorBody = {
  error?: { code?: string; message?: string };
};

export function apiUrl(): string {
  const base = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");
  if (!base) {
    throw new MediaGenerationError(
      "misconfigured",
      "EXPO_PUBLIC_API_URL is not set",
    );
  }
  return base;
}

export function apiKey(): string {
  const key = process.env.EXPO_PUBLIC_API_KEY?.trim();
  if (!key) {
    throw new MediaGenerationError(
      "misconfigured",
      "EXPO_PUBLIC_API_KEY is not set",
    );
  }
  return key;
}

export function isAbortError(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) {
    return true;
  }
  if (error instanceof MediaGenerationError && error.code === "upload_interrupted") {
    return true;
  }
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);
  return name === "AbortError" || /aborterror|cancelled|canceled/i.test(message);
}

export function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw cancelledError();
  }
}

export function cancelledError(cause?: unknown): MediaGenerationError {
  return new MediaGenerationError(
    "upload_interrupted",
    "The request was cancelled",
    { cause, retryable: false },
  );
}

export async function delay(ms: number, signal?: AbortSignal): Promise<void> {
  throwIfAborted(signal);
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(cancelledError());
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export async function apiFetch(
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
    if (isAbortError(error, init.signal ?? undefined) || (controller.signal.aborted && init.signal?.aborted)) {
      throw cancelledError(error);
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

export async function backgroundJsonPost(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<{ status: number; json: unknown }> {
  throwIfAborted(signal);
  const file = new File(Paths.cache, `basalt-api-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`);
  if (!file.exists) {
    file.create();
  }
  file.write(JSON.stringify(body));

  const task = file.createUploadTask(`${apiUrl()}${path}`, {
    httpMethod: "POST",
    uploadType: UploadType.BINARY_CONTENT,
    sessionType: "background",
    mimeType: "application/json",
    signal,
    headers: {
      authorization: `Bearer ${apiKey()}`,
      "content-type": "application/json",
    },
  });

  try {
    const result = await task.uploadAsync();
    task.release();
    try {
      if (file.exists) {
        file.delete();
      }
    } catch {
      // ignore
    }

    let json: unknown = {};
    if (result.body) {
      try {
        json = JSON.parse(result.body) as unknown;
      } catch {
        throw new MediaGenerationError(
          "inference_failed",
          "The API returned an invalid response",
          { status: result.status, retryable: true },
        );
      }
    }
    return { status: result.status, json };
  } catch (error) {
    if (isAbortError(error, signal)) {
      try {
        task.cancel();
      } catch {
        // ignore
      }
      task.release();
      try {
        if (file.exists) {
          file.delete();
        }
      } catch {
        // ignore
      }
      throw cancelledError(error);
    }
    if (error instanceof MediaGenerationError) {
      throw error;
    }
    // Keep the request file and native session so iOS can finish the transfer.
    throw new MediaGenerationError("network", "Could not reach the API", {
      cause: error,
      retryable: true,
    });
  }
}

export async function readApiJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  let parsed: T & ApiErrorBody;
  try {
    parsed = (text ? JSON.parse(text) : {}) as T & ApiErrorBody;
  } catch {
    throw new MediaGenerationError(
      "inference_failed",
      "The API returned an invalid response",
      { status: response.status, retryable: true },
    );
  }

  if (!response.ok && response.status !== 202) {
    const code = parsed.error?.code ?? "inference_failed";
    throw new MediaGenerationError(
      code,
      parsed.error?.message ?? "The API request failed",
      {
        status: response.status,
        retryable:
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500,
      },
    );
  }

  return parsed;
}

export async function withRetries<T>(
  operation: () => Promise<T>,
  options: {
    attempts: number;
    delayMs: number;
    signal?: AbortSignal;
    retry?: (error: unknown) => boolean;
  },
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= options.attempts; attempt += 1) {
    throwIfAborted(options.signal);
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (isAbortError(error, options.signal)) {
        throw cancelledError(error);
      }
      const retryable =
        options.retry?.(error) ??
        (error instanceof MediaGenerationError && error.retryable);
      if (!retryable || attempt >= options.attempts) {
        break;
      }
      await delay(options.delayMs * attempt, options.signal);
    }
  }
  throw lastError;
}
