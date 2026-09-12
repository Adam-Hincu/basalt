import type { ServerError, ServerErrorCode, ServerResult } from "./types";

export function ok<T>(data: T): ServerResult<T> {
  return { ok: true, data };
}

export function fail(error: ServerError): ServerResult<never> {
  return { ok: false, error };
}

export function invalid(message: string, details?: unknown): ServerResult<never> {
  return fail({ code: "invalid-input", message, details });
}

export function aborted(message = "Request was cancelled."): ServerError {
  return { code: "aborted", message };
}

export function fromUnknown(cause: unknown, code: ServerErrorCode = "http"): ServerError {
  if (isAbort(cause)) {
    return aborted();
  }
  if (cause instanceof Error) {
    return {
      code: isNetwork(cause) ? "network" : code,
      message: cause.message || cause.name,
      cause,
    };
  }
  return { code, message: String(cause), cause };
}

export function isAbort(cause: unknown): boolean {
  if (cause instanceof Error && cause.name === "AbortError") {
    return true;
  }
  return typeof cause === "object" && cause !== null && "name" in cause && cause.name === "AbortError";
}

function isNetwork(error: Error): boolean {
  const haystack = `${error.name} ${error.message}`.toLowerCase();
  return (
    haystack.includes("network") ||
    haystack.includes("failed to fetch") ||
    haystack.includes("internet") ||
    haystack.includes("unreachable") ||
    haystack.includes("timed out") ||
    haystack.includes("timeout")
  );
}
