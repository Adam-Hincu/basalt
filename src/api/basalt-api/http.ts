import { API_TIMEOUT_MS, RETRY_LIMIT, authHeaders, readConfig } from "./config";
import { setOnline } from "./connection";
import { error, fail, isBasaltError, ok } from "./error";
import type { BasaltError, BasaltResult } from "./types";

type Method = "GET" | "POST";

type RequestOptions = {
  path: string;
  method?: Method;
  body?: unknown;
  retry?: boolean;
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
    await sleep(backoff(attempt));
  }

  return fail(last);
}

async function send<T>(
  baseUrl: string,
  apiKey: string,
  method: Method,
  options: RequestOptions,
): Promise<BasaltResult<T>> {
  const url = `${baseUrl}${options.path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

  try {
    const init: RequestInit = {
      method,
      headers: {
        ...authHeaders(apiKey),
        ...(options.body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      signal: controller.signal,
    };

    if (options.body !== undefined) {
      const body = sanitizeBody(options.body);
      if (!body.ok) {
        return body;
      }
      init.body = JSON.stringify(body.data);
    }

    const response = await fetch(url, init);
    setOnline(true);
    const parsed = await readJson(response);

    if (response.ok) {
      if (!parsed.ok) {
        return parsed;
      }
      return ok(parsed.data as T);
    }

    return fail(fromHttp(response.status, parsed.ok ? parsed.data : undefined));
  } catch (cause) {
    const failure = fromNetwork(cause);
    if (failure.code === "NETWORK") {
      setOnline(false);
    }
    return fail(failure);
  } finally {
    clearTimeout(timer);
  }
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

async function readJson(response: Response): Promise<BasaltResult<unknown>> {
  const text = await response.text();
  if (text.trim().length === 0) {
    return ok(undefined);
  }
  try {
    return ok(JSON.parse(text) as unknown);
  } catch {
    return fail(
      error("PROTOCOL", "Response was not valid JSON", response.status >= 500, {
        status: response.status,
      }),
    );
  }
}

export function fromHttp(status: number, body: unknown): BasaltError {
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

export function backoff(attempt: number): number {
  return Math.min(8_000, 400 * 2 ** (attempt - 1)) + Math.floor(Math.random() * 200);
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
