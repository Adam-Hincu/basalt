import { create, exists, read as readFile, update } from "@/api/files";

import { aborted, fail, fromUnknown, isAbort, ok } from "./error";
import { log, preview } from "./log";
import { parseError, parseHealth, parseSession } from "./parse";
import type { Health, ServerResult, Session } from "./types";

const SESSION_FILE = { root: "support" as const, path: "basalt-session.json" };
const SKEW_MS = 60_000;
const JSON_TIMEOUT_MS = 20_000;

type RequestSpec<T> = {
  method: "GET" | "POST";
  path: string;
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs?: number;
  retried?: boolean;
  parse: (body: unknown, requestId?: string) => ServerResult<T>;
};

type Config = {
  origin: string;
  appId: string;
};

let memory: Session | null = null;

export function config(): ServerResult<Config> {
  const origin = trim(process.env.EXPO_PUBLIC_BASALT_SERVER_URL);
  const appId = trim(process.env.EXPO_PUBLIC_BASALT_APP_ID);
  if (!origin) {
    return fail({
      code: "config",
      message: "EXPO_PUBLIC_BASALT_SERVER_URL is not set. Add it to .env.local.",
    });
  }
  if (!appId) {
    return fail({
      code: "config",
      message: "EXPO_PUBLIC_BASALT_APP_ID is not set. Add it to .env.local.",
    });
  }
  try {
    return ok({ origin: new URL(origin).origin, appId });
  } catch {
    return fail({
      code: "config",
      message: `EXPO_PUBLIC_BASALT_SERVER_URL is not a valid URL: "${origin}"`,
    });
  }
}

export async function health(signal?: AbortSignal): Promise<ServerResult<Health>> {
  return request({
    method: "GET",
    path: "/v1/health",
    signal,
    parse: parseHealth,
  });
}

export async function request<T>(spec: RequestSpec<T>): Promise<ServerResult<T>> {
  const cfg = config();
  if (!cfg.ok) {
    return cfg;
  }

  const headers: Record<string, string> = {
    accept: "application/json",
    "x-basalt-app-id": cfg.data.appId,
    ...spec.headers,
  };
  if (spec.body !== undefined) {
    headers["content-type"] = "application/json";
  }
  if (spec.auth) {
    const token = await session(spec.signal);
    if (!token.ok) {
      return token;
    }
    headers.authorization = `Bearer ${token.data}`;
  }

  const url = `${cfg.data.origin}${spec.path}`;
  const started = Date.now();
  const timeout = attachTimeout(spec.signal, spec.timeoutMs ?? JSON_TIMEOUT_MS);

  log("debug", "http→", {
    method: spec.method,
    path: spec.path,
    data: spec.body === undefined ? undefined : { body: spec.body },
  });

  try {
    const response = await fetch(url, {
      method: spec.method,
      headers,
      body: spec.body === undefined ? undefined : JSON.stringify(spec.body),
      signal: timeout.signal,
    });
    const requestId = response.headers.get("x-request-id") ?? undefined;
    const text = await response.text();
    const ms = Date.now() - started;

    let body: unknown = {};
    if (text.trim()) {
      try {
        body = JSON.parse(text) as unknown;
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        log("error", "http←", {
          method: spec.method,
          path: spec.path,
          status: response.status,
          requestId,
          ms,
          message: `invalid JSON: ${message}`,
        });
        return fail({
          code: "http",
          message: `Server returned ${response.status} with a body that is not JSON: ${message}. Body: ${preview(text)}`,
          status: response.status,
          requestId,
          details: text,
        });
      }
    }

    if (!response.ok) {
      const error = parseError(body, response.status, requestId);
      log("error", "http←", {
        method: spec.method,
        path: spec.path,
        status: response.status,
        requestId,
        ms,
        message: error.message,
        data: { serverCode: error.serverCode },
      });
      if (spec.auth && response.status === 401 && !spec.retried) {
        await clearSession();
        return request({ ...spec, retried: true });
      }
      return fail(error);
    }

    const parsed = spec.parse(body, requestId);
    if (!parsed.ok) {
      parsed.error.requestId ??= requestId;
      log("error", "http←", {
        method: spec.method,
        path: spec.path,
        status: response.status,
        requestId,
        ms,
        message: parsed.error.message,
      });
      return parsed;
    }

    log("info", "http←", {
      method: spec.method,
      path: spec.path,
      status: response.status,
      requestId,
      ms,
    });
    return parsed;
  } catch (cause) {
    const ms = Date.now() - started;
    if (isAbort(cause) || timeout.signal.aborted) {
      const code = spec.signal?.aborted ? "aborted" : "timeout";
      log("warn", "http←", { method: spec.method, path: spec.path, ms, message: code });
      return fail({
        code,
        message:
          code === "aborted"
            ? "Request was cancelled."
            : `Request to ${spec.method} ${spec.path} timed out after ${spec.timeoutMs ?? JSON_TIMEOUT_MS}ms.`,
      });
    }
    const error = fromUnknown(cause, "network");
    log("error", "http←", {
      method: spec.method,
      path: spec.path,
      ms,
      message: error.message,
    });
    return fail({
      ...error,
      message: `${spec.method} ${spec.path} failed: ${error.message}`,
    });
  } finally {
    timeout.dispose();
  }
}

export async function session(signal?: AbortSignal): Promise<ServerResult<string>> {
  const cached = await loadSession();
  if (cached && Date.parse(cached.expiresAt) - SKEW_MS > Date.now()) {
    return ok(cached.token);
  }

  const created = await request({
    method: "POST",
    path: "/v1/sessions",
    signal,
    parse: parseSession,
  });
  if (!created.ok) {
    return created;
  }

  memory = created.data;
  await persistSession(created.data);
  log("info", "session", {
    data: { id: created.data.id, expiresAt: created.data.expiresAt },
  });
  return ok(created.data.token);
}

export async function sleep(ms: number, signal?: AbortSignal): Promise<ServerResult<undefined>> {
  if (signal?.aborted) {
    return fail(aborted());
  }
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve(ok(undefined));
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(fail(aborted()));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

async function loadSession(): Promise<Session | null> {
  if (memory && Date.parse(memory.expiresAt) - SKEW_MS > Date.now()) {
    return memory;
  }

  const found = await exists(SESSION_FILE);
  if (!found.ok || !found.data.exists) {
    return null;
  }

  const file = await readFile({ target: SESSION_FILE, encoding: "utf8" });
  if (!file.ok || file.data.encoding !== "utf8") {
    return null;
  }

  try {
    const parsed = JSON.parse(file.data.text) as unknown;
    const session = parseSession({ session: parsed });
    if (!session.ok) {
      return null;
    }
    memory = session.data;
    return memory;
  } catch {
    return null;
  }
}

async function persistSession(next: Session): Promise<void> {
  const payload = JSON.stringify(next);
  const found = await exists(SESSION_FILE);
  if (!found.ok) {
    log("warn", "session", { message: `Could not persist session: ${found.error.message}` });
    return;
  }
  const written = found.data.exists
    ? await update({ target: SESSION_FILE, contents: payload })
    : await create({ target: SESSION_FILE, kind: "file", contents: payload, intermediates: true });
  if (!written.ok) {
    log("warn", "session", { message: `Could not persist session: ${written.error.message}` });
  }
}

async function clearSession(): Promise<void> {
  memory = null;
  const found = await exists(SESSION_FILE);
  if (!found.ok || !found.data.exists) {
    return;
  }
  const wiped = await update({ target: SESSION_FILE, contents: "{}" });
  if (!wiped.ok) {
    log("warn", "session", { message: `Could not clear session: ${wiped.error.message}` });
  }
}

export function attachTimeout(
  signal: AbortSignal | undefined,
  ms: number,
): { signal: AbortSignal; dispose: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  return {
    signal: controller.signal,
    dispose: () => {
      clearTimeout(timer);
      signal?.removeEventListener("abort", onAbort);
    },
  };
}

function trim(value: string | undefined): string {
  return value?.trim() ?? "";
}
