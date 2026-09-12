import type { JobError, JobErrorCode, JobResult } from "./types";

export function ok<T>(data: T): JobResult<T> {
  return { ok: true, data };
}

export function fail(error: JobError): JobResult<never> {
  return { ok: false, error };
}

export function invalid(message: string): JobResult<never> {
  return fail({ code: "invalid-input", message });
}

export function fromUnknown(cause: unknown, fallback: JobErrorCode = "io"): JobError {
  if (isJobError(cause)) {
    return cause;
  }

  const inspected = inspect(cause);
  return {
    code: classify(inspected, fallback),
    message: inspected.message,
    cause,
  };
}

export function isJobError(value: unknown): value is JobError {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    "message" in value &&
    typeof (value as JobError).code === "string" &&
    typeof (value as JobError).message === "string"
  );
}

export function isTerminal(status: string): boolean {
  return status === "completed" || status === "failed";
}

type Inspected = {
  message: string;
  name?: string;
};

function inspect(cause: unknown): Inspected {
  if (cause instanceof Error) {
    return {
      message: cause.message || cause.name,
      name: cause.name,
    };
  }
  if (typeof cause === "object" && cause !== null && "message" in cause) {
    const message = (cause as { message?: unknown }).message;
    if (typeof message === "string" && message.length > 0) {
      return { message };
    }
  }
  return { message: String(cause) };
}

function classify(inspected: Inspected, fallback: JobErrorCode): JobErrorCode {
  const haystack = `${inspected.name ?? ""} ${inspected.message}`.toLowerCase();
  if (haystack.includes("aborterror") || haystack.includes("timed out") || haystack.includes("timeout")) {
    return "timeout";
  }
  if (
    haystack.includes("network") ||
    haystack.includes("fetch") ||
    haystack.includes("internet") ||
    haystack.includes("offline") ||
    haystack.includes("connection")
  ) {
    return "network";
  }
  if (haystack.includes("not found") || haystack.includes("no such file")) {
    return "not-found";
  }
  return fallback;
}
