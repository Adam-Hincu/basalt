import type {
  MicrophonePermissionStatus,
  RecordError,
  RecordErrorCode,
  RecordResult,
} from "./types";

export function ok<T>(data: T): RecordResult<T> {
  return { ok: true, data };
}

export function fail(error: RecordError): RecordResult<never> {
  return { ok: false, error };
}

export function fromUnknown(cause: unknown): RecordError {
  const inspected = inspect(cause);
  return {
    code: classify(inspected),
    message: inspected.message,
    cocoa: inspected.cocoa,
    native: inspected.native,
    cause,
  };
}

export function permissionDenied(
  status: Exclude<MicrophonePermissionStatus, "granted">,
): RecordResult<never> {
  return fail({
    code: "permission",
    message:
      status === "denied"
        ? "Microphone permission is denied"
        : "Microphone permission is not granted",
    status,
  });
}

type Inspected = {
  message: string;
  native?: string;
  cocoa?: number;
};

function inspect(cause: unknown): Inspected {
  if (cause instanceof Error) {
    const extra = cause as Error & {
      code?: unknown;
      domain?: unknown;
      nativeCode?: unknown;
    };
    return {
      message: cause.message || cause.name,
      native: stringify(extra.code) ?? cause.name,
      cocoa: cocoaCode(extra.code, extra.nativeCode, cause.message),
    };
  }

  if (typeof cause === "object" && cause !== null) {
    const extra = cause as {
      message?: unknown;
      code?: unknown;
      domain?: unknown;
      nativeCode?: unknown;
    };
    const message =
      typeof extra.message === "string" && extra.message.length > 0
        ? extra.message
        : JSON.stringify(cause);
    return {
      message,
      native: stringify(extra.code),
      cocoa: cocoaCode(extra.code, extra.nativeCode, message),
    };
  }

  return { message: String(cause) };
}

function classify(inspected: Inspected): RecordErrorCode {
  const haystack = `${inspected.native ?? ""} ${inspected.message}`.toLowerCase();

  if (
    haystack.includes("audiopermission") ||
    haystack.includes("recording permission") ||
    haystack.includes("microphone permission")
  ) {
    return "permission";
  }
  if (
    haystack.includes("mediaservices") ||
    haystack.includes("media services")
  ) {
    return "interrupted";
  }
  if (
    haystack.includes("recordingdisabled") ||
    haystack.includes("not allowed") ||
    haystack.includes("failed to prepare") ||
    haystack.includes("failed to configure audio session") ||
    haystack.includes("did not start") ||
    haystack.includes("not ready")
  ) {
    return "unavailable";
  }

  return "io";
}

function cocoaCode(
  code: unknown,
  nativeCode: unknown,
  message: string,
): number | undefined {
  for (const value of [code, nativeCode]) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
  }

  const matched = message.match(/Code\s*=\s*(-?\d+)/i);
  if (matched) {
    return Number(matched[1]);
  }

  return undefined;
}

function stringify(value: unknown): string | undefined {
  if (typeof value === "string" && value.length > 0) {
    return value;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  return undefined;
}
