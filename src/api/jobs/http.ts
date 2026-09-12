import { appSecret, endpoint, HTTP_TIMEOUT_MS } from "./config";
import { fail, fromUnknown } from "./error";
import type { JobError, JobErrorCode, JobResult } from "./types";

export type HttpResponse<T = unknown> = {
  http: number;
  json: T;
  raw: string;
};

export async function request<T = unknown>(
  path: string,
  init: RequestInit = {},
): Promise<JobResult<HttpResponse<T>>> {
  const secret = appSecret();
  if (!secret) {
    return fail({
      code: "misconfigured",
      message: "EXPO_PUBLIC_BASALT_APP_SECRET is not set",
    });
  }

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${secret}`);
  headers.set("X-Basalt-App-Secret", secret);
  headers.set("Accept", "application/json");
  if (init.body != null && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  try {
    const response = await fetch(endpoint(path), {
      ...init,
      headers,
      signal: init.signal ?? timeoutSignal(HTTP_TIMEOUT_MS),
    });
    const raw = await response.text();
    const json = parseJson(raw);
    const error = readError(json, response.status);

    if (response.status === 409) {
      return {
        ok: true,
        data: { http: response.status, json: (json ?? {}) as T, raw },
      };
    }

    if (!response.ok && response.status !== 202) {
      return fail(error ?? classifyHttp(response.status, raw));
    }

    return {
      ok: true,
      data: { http: response.status, json: (json ?? {}) as T, raw },
    };
  } catch (cause) {
    return fail(fromUnknown(cause, "network"));
  }
}

export function post<T = unknown>(path: string, body?: unknown): Promise<JobResult<HttpResponse<T>>> {
  return request<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export function get<T = unknown>(path: string): Promise<JobResult<HttpResponse<T>>> {
  return request<T>(path, { method: "GET" });
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function asString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function parseJson(raw: string): unknown {
  if (raw.trim().length === 0) {
    return {};
  }
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return { message: raw };
  }
}

function readError(json: unknown, http: number): JobError | null {
  if (!isRecord(json)) {
    return null;
  }
  const nested = isRecord(json.error) ? json.error : json;
  const message = asString(nested.message);
  const code = asString(nested.code);
  if (!message && !code) {
    return null;
  }
  return {
    code: mapErrorCode(code, http),
    message: message ?? code ?? `Request failed (${http})`,
    http,
  };
}

function classifyHttp(http: number, raw: string): JobError {
  return {
    code: mapErrorCode(undefined, http),
    message: raw.trim() || `Request failed (${http})`,
    http,
  };
}

function mapErrorCode(code: string | undefined, http: number): JobErrorCode {
  const normalized = (code ?? "").toLowerCase().replace(/_/g, "-");
  const known: JobErrorCode[] = [
    "invalid-input",
    "unauthorized",
    "not-found",
    "conflict",
    "unsupported-media",
    "payload-too-large",
    "upload-expired",
    "rate-limited",
    "network",
    "timeout",
    "io",
    "server",
    "failed",
    "misconfigured",
  ];
  if (known.includes(normalized as JobErrorCode)) {
    return normalized as JobErrorCode;
  }
  if (http === 400 || http === 422) return "invalid-input";
  if (http === 401 || http === 403) return "unauthorized";
  if (http === 404) return "not-found";
  if (http === 409) return "conflict";
  if (http === 410 || http === 419) return "upload-expired";
  if (http === 413) return "payload-too-large";
  if (http === 415) return "unsupported-media";
  if (http === 429) return "rate-limited";
  if (http >= 500) return "server";
  return "server";
}

function timeoutSignal(ms: number): AbortSignal {
  const timeout = AbortSignal as typeof AbortSignal & {
    timeout?: (delay: number) => AbortSignal;
  };
  if (typeof timeout.timeout === "function") {
    return timeout.timeout(ms);
  }
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}
