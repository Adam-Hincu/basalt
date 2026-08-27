import {
  generateErrorMessageKey,
  type GenerateErrorCode,
} from "./types";

export class MediaGenerationError extends Error {
  readonly code: GenerateErrorCode | string;
  readonly status?: number;
  readonly retryable: boolean;

  constructor(
    code: GenerateErrorCode | string,
    message: string,
    options?: { status?: number; retryable?: boolean; cause?: unknown },
  ) {
    super(message, options?.cause != null ? { cause: options.cause } : undefined);
    this.name = "MediaGenerationError";
    this.code = code;
    this.status = options?.status;
    this.retryable = options?.retryable ?? false;
  }

  get messageKey(): (typeof generateErrorMessageKey)[GenerateErrorCode] {
    return generationErrorMessageKey(this.code);
  }
}

export function generationErrorMessageKey(
  code: string | undefined,
): (typeof generateErrorMessageKey)[GenerateErrorCode] {
  if (code && code in generateErrorMessageKey) {
    return generateErrorMessageKey[code as GenerateErrorCode];
  }
  return generateErrorMessageKey.inference_failed;
}

export function isUploadInterruptedError(
  error: unknown,
): error is MediaGenerationError {
  return error instanceof MediaGenerationError && error.code === "upload_interrupted";
}

export function toMediaGenerationError(error: unknown): MediaGenerationError {
  if (error instanceof MediaGenerationError) {
    return error;
  }
  if (error instanceof Error) {
    return new MediaGenerationError("inference_failed", error.message, {
      cause: error,
      retryable: false,
    });
  }
  return new MediaGenerationError("inference_failed", "Generation failed", {
    retryable: false,
  });
}

export function mapApiErrorCode(
  code: string | undefined,
  status: number,
): GenerateErrorCode {
  if (code && code in generateErrorMessageKey) {
    return code as GenerateErrorCode;
  }

  switch (code) {
    case "gemini_error":
    case "invalid_response":
    case "empty_response":
    case "internal_error":
      if (status === 429) {
        return "rate_limited";
      }
      if (status === 503) {
        return "busy";
      }
      if (status === 408 || status === 504) {
        return "timeout";
      }
      return "inference_failed";
    case "file_processing":
      return "timeout";
    default:
      break;
  }

  if (status === 401) {
    return "unauthorized";
  }
  if (status === 408 || status === 504) {
    return "timeout";
  }
  if (status === 429) {
    return "rate_limited";
  }
  if (status === 503) {
    return "busy";
  }
  if (status === 413) {
    return "file_too_large";
  }
  if (status === 415) {
    return "unsupported_media_type";
  }
  return "inference_failed";
}

export function isRetryableApiError(code: GenerateErrorCode, status: number): boolean {
  if (
    code === "rate_limited" ||
    code === "unauthorized" ||
    code === "file_too_large" ||
    code === "unsupported_media_type" ||
    code === "file_processing_failed" ||
    code === "upload_interrupted" ||
    code === "misconfigured" ||
    code === "validation" ||
    code === "timeout" ||
    code === "inference_failed"
  ) {
    return false;
  }
  if (code === "busy" || code === "network") {
    return true;
  }
  return status === 408 || status >= 500;
}
