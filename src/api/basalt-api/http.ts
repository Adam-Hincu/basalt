import { File, Paths, UploadType } from "expo-file-system";
import { downloadAsync, FileSystemSessionType } from "expo-file-system/legacy";

import { RETRY_LIMIT, authHeaders, readConfig } from "./config";
import { error, fail, isBasaltError, ok } from "./error";
import { delay } from "./runtime";
import type { BasaltError, BasaltResult } from "./types";

type Method = "GET" | "POST";

type RequestOptions = {
  path: string;
  method?: Method;
  body?: unknown;
  retry?: boolean;
};

type BackgroundResponse = {
  status: number;
  body: string;
  headers: Record<string, string>;
};

const FORBIDDEN_BODY_KEYS = new Set([
  "prompt",
  "model",
  "geminiKey",
  "gemini_key",
  "apiKey",
  "api_key",
  "generationConfig",
  "systemInstruction",
  "safetySettings",
]);

export async function apiRequest<T>(options: RequestOptions): Promise<BasaltResult<T>> {
  const config = readConfig();
  if (!config.ok) {
    return config;
  }

  const method = options.method ?? "GET";
  const attempts = options.retry === false ? 1 : RETRY_LIMIT;
  let last = error("NETWORK", "Request failed", true);

  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const result = await send<T>(config.data.baseUrl, config.data.apiKey, method, options);
    if (result.ok) {
      return result;
    }
    last = result.error;
    if (!last.retryable || attempt === attempts) {
      return result;
    }
    await delay(backoff(attempt));
  }

  return fail(last);
}

export async function backgroundPost(input: {
  url: string;
  headers?: Record<string, string>;
  body?: string;
}): Promise<BasaltResult<BackgroundResponse>> {
  const file = requestFile("post");
  try {
    if (!file.exists) {
      file.create({ intermediates: true, overwrite: true });
    }
    file.write(input.body ?? "");
    const result = await file.upload(input.url, {
      httpMethod: "POST",
      uploadType: UploadType.BINARY_CONTENT,
      sessionType: "background",
      headers: input.headers,
    });
    return ok({
      status: result.status,
      body: result.body,
      headers: result.headers,
    });
  } catch (cause) {
    return fail(fromNetwork(cause));
  } finally {
    removeQuietly(file);
  }
}

async function send<T>(
  baseUrl: string,
  apiKey: string,
  method: Method,
  options: RequestOptions,
): Promise<BasaltResult<T>> {
  const url = `${baseUrl}${options.path}`;
  const headers = {
    ...authHeaders(apiKey),
    ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
  };

  let transferred: BasaltResult<BackgroundResponse>;
  if (method === "GET") {
    transferred = await backgroundGet(url, headers);
  } else {
    const body = sanitizeBody(options.body ?? {});
    if (!body.ok) {
      return body;
    }
    transferred = await backgroundPost({
      url,
      headers,
      body: JSON.stringify(body.data),
    });
  }

  if (!transferred.ok) {
    return transferred;
  }

  const parsed = readJson(transferred.data.body, transferred.data.status);
  if (transferred.data.status >= 200 && transferred.data.status < 300) {
    if (!parsed.ok) {
      return parsed;
    }
    return ok(parsed.data as T);
  }

  return fail(fromHttp(transferred.data.status, parsed.ok ? parsed.data : undefined));
}

async function backgroundGet(
  url: string,
  headers: Record<string, string>,
): Promise<BasaltResult<BackgroundResponse>> {
  const file = requestFile("get");
  try {
    const result = await downloadAsync(url, file.uri, {
      headers,
      sessionType: FileSystemSessionType.BACKGROUND,
    });
    const body = file.exists ? file.textSync() : "";
    return ok({
      status: result.status,
      body,
      headers: result.headers,
    });
  } catch (cause) {
    return fail(fromNetwork(cause));
  } finally {
    removeQuietly(file);
  }
}

function requestFile(kind: "get" | "post"): File {
  const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
  const file = new File(Paths.cache, "basalt-api", `${kind}-${stamp}.json`);
  const directory = file.parentDirectory;
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return file;
}

function sanitizeBody(body: unknown): BasaltResult<unknown> {
  if (body === undefined) {
    return ok(undefined);
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return fail(error("INTERNAL", "Request body must be an object"));
  }

  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(body)) {
    if (FORBIDDEN_BODY_KEYS.has(key)) {
      return fail(error("INTERNAL", `Refusing to send '${key}' to Basalt`));
    }
    if (value !== undefined) {
      next[key] = value;
    }
  }
  return ok(next);
}

function readJson(text: string, status: number): BasaltResult<unknown> {
  if (text.trim().length === 0) {
    return ok(undefined);
  }
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return fail(
      error("PROTOCOL", "Response was not valid JSON", status >= 500, {
        status,
      }),
    );
  }
}

function fromHttp(status: number, body: unknown): BasaltError {
  const remote = readError(body);
  if (remote) {
    return {
      code: remote.code ?? `HTTP_${status}`,
      message: remote.message ?? `Request failed with status ${status}`,
      retryable: remote.retryable ?? retryableStatus(status),
      details: remote.details === undefined ? { status } : { status, details: remote.details },
    };
  }
  return error(`HTTP_${status}`, `Request failed with status ${status}`, retryableStatus(status), {
    status,
  });
}

function readError(body: unknown): Partial<BasaltError> | null {
  if (typeof body !== "object" || body === null || !("error" in body)) {
    return null;
  }
  const value = (body as { error: unknown }).error;
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const next = value as Partial<BasaltError>;
  if (typeof next.code !== "string" || typeof next.message !== "string") {
    return null;
  }
  return next;
}

function fromNetwork(cause: unknown): BasaltError {
  if (isBasaltError(cause)) {
    return cause;
  }
  if (cause instanceof Error) {
    const aborted = cause.name === "AbortError" || cause.name === "TimeoutError";
    return error(
      aborted ? "TIMEOUT" : "NETWORK",
      aborted ? "Basalt API request timed out" : cause.message || "Network request failed",
      true,
    );
  }
  return error("NETWORK", "Network request failed", true);
}

function retryableStatus(status: number): boolean {
  return status === 408 || status === 429 || status >= 500;
}

function backoff(attempt: number): number {
  return Math.min(8_000, 400 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 200);
}

function removeQuietly(file: File) {
  try {
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Temp request body is best-effort.
  }
}
