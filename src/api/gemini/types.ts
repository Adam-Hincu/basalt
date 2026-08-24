export const generateErrorMessageKey = {
  upload_interrupted: "generate.uploadInterrupted",
  upload_failed: "generate.uploadFailed",
  inference_failed: "generate.inferenceFailed",
  file_too_large: "generate.fileTooLarge",
  unsupported_media_type: "generate.unsupportedType",
  timeout: "generate.timeout",
  rate_limited: "generate.rateLimited",
  file_processing_failed: "generate.processingFailed",
  unauthorized: "generate.unauthorized",
  network: "generate.network",
} as const;

export type GenerateErrorCode = keyof typeof generateErrorMessageKey;

export type MediaInput = {
  uri: string;
  mimeType?: string;
  sizeBytes?: number;
  name?: string;
};

export type GenerateWithMediaInput = {
  file: string | MediaInput;
  /** Optional extra user message. The system prompt always lives on the Vercel API. */
  prompt?: string;
  signal?: AbortSignal;
  onProgress?: (progress: { bytesSent: number; totalBytes: number }) => void;
};

export type GenerateWithMediaResult = {
  text: string;
  model: string;
};
