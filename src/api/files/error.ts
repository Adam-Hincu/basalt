import type { FileError, FileErrorCode, FileResult } from "./types";

export function ok<T>(data: T): FileResult<T> {
  return { ok: true, data };
}

export function fail(error: FileError): FileResult<never> {
  return { ok: false, error };
}

export function invalid(message: string, path?: string): FileResult<never> {
  return fail({ code: "invalid-input", message, path });
}

export function fromUnknown(cause: unknown, path?: string): FileError {
  const inspected = inspect(cause);
  return {
    code: classify(inspected),
    message: inspected.message,
    path,
    cocoa: inspected.cocoa,
    native: inspected.native,
    cause,
  };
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

const cocoaCodes = new Set([
  4, 255, 256, 257, 258, 259, 260, 261, 262, 263, 264, 512, 513, 514, 516, 517,
  518, 640, 642,
]);

function classify(inspected: Inspected): FileErrorCode {
  const cocoa = inspected.cocoa;
  if (cocoa === 4 || cocoa === 260) return "not-found";
  if (cocoa === 516) return "already-exists";
  if (cocoa === 257 || cocoa === 513 || cocoa === 642) return "permission";
  if (cocoa === 258 || cocoa === 514) return "invalid-name";
  if (cocoa === 640) return "no-space";

  const haystack = `${inspected.native ?? ""} ${inspected.message}`.toLowerCase();

  if (haystack.includes("alreadyexists") || haystack.includes("already exists")) {
    return "already-exists";
  }
  if (
    haystack.includes("missingpermission") ||
    haystack.includes("no permission") ||
    haystack.includes("not writable") ||
    haystack.includes("not readable")
  ) {
    return "permission";
  }
  if (
    haystack.includes("does not exist") ||
    haystack.includes("nosuchfile") ||
    haystack.includes("not exist") ||
    haystack.includes("path does not exist")
  ) {
    return "not-found";
  }
  if (haystack.includes("invalidtypefile") || haystack.includes("folder with the same name")) {
    return "not-a-file";
  }
  if (haystack.includes("invalidtypedirectory") || haystack.includes("file with the same name")) {
    return "not-a-directory";
  }
  if (haystack.includes("directorytofile") || haystack.includes("copy or move a directory to a file")) {
    return "conflict";
  }
  if (haystack.includes("invalid file name") || haystack.includes("invalidfilename")) {
    return "invalid-name";
  }
  if (
    haystack.includes("out of space") ||
    haystack.includes("no space") ||
    haystack.includes("outofspace")
  ) {
    return "no-space";
  }

  return "io";
}

function cocoaCode(code: unknown, nativeCode: unknown, message: string): number | undefined {
  for (const value of [code, nativeCode]) {
    if (typeof value === "number" && cocoaCodes.has(value)) {
      return value;
    }
  }

  const matched = message.match(/Code\s*=\s*(\d+)/i);
  if (matched) {
    const value = Number(matched[1]);
    if (cocoaCodes.has(value)) {
      return value;
    }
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
