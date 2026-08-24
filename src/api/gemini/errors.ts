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
    this.retryable = options?.retryable ?? code === "upload_interrupted";
  }

  get messageKey(): string | undefined {
    return this.code in generateErrorMessageKey
      ? generateErrorMessageKey[this.code as GenerateErrorCode]
      : undefined;
  }
}

export function isUploadInterruptedError(
  error: unknown,
): error is MediaGenerationError {
  return error instanceof MediaGenerationError && error.code === "upload_interrupted";
}
