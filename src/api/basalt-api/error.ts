import type { BasaltError, BasaltResult, Job } from "./types";

export function ok<T>(data: T): BasaltResult<T> {
  return { ok: true, data };
}

export function fail(error: BasaltError): BasaltResult<never> {
  return { ok: false, error };
}

export function error(
  code: string,
  message: string,
  retryable = false,
  details?: unknown,
): BasaltError {
  return details === undefined
    ? { code, message, retryable }
    : { code, message, retryable, details };
}

export function invalid(message: string, details?: unknown): BasaltResult<never> {
  return fail(error("INVALID_INPUT", message, false, details));
}

export function fromUnknown(cause: unknown, fallback = "Unexpected error"): BasaltError {
  if (isBasaltError(cause)) {
    return cause;
  }
  if (cause instanceof Error) {
    return error(codeFromName(cause.name), cause.message || fallback, isRetryableName(cause.name), {
      name: cause.name,
    });
  }
  return error("INTERNAL", fallback, false, { cause: String(cause) });
}

export function isBasaltError(value: unknown): value is BasaltError {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const next = value as Partial<BasaltError>;
  return (
    typeof next.code === "string" &&
    typeof next.message === "string" &&
    typeof next.retryable === "boolean"
  );
}

export function failedJob(job: Job): BasaltResult<never> {
  const remote = job.error;
  return fail(
    error(
      remote?.code ?? "JOB_FAILED",
      remote?.message ?? "Job failed",
      remote?.retryable ?? false,
      {
        jobId: job.id,
        status: job.status,
        details: remote?.details,
      },
    ),
  );
}

function codeFromName(name: string): string {
  if (name === "AbortError" || name === "TimeoutError") {
    return "TIMEOUT";
  }
  if (name === "TypeError") {
    return "NETWORK";
  }
  return "INTERNAL";
}

function isRetryableName(name: string): boolean {
  return name === "AbortError" || name === "TimeoutError" || name === "TypeError";
}
