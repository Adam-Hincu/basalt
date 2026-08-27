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
  busy: "generate.busy",
  validation: "generate.inferenceFailed",
  misconfigured: "generate.unauthorized",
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
  /** Note id that should receive title/markdown when generation completes. */
  noteId?: string;
  /** Optional extra user message. The system prompt always lives on the Vercel API. */
  prompt?: string;
  /** When true, the job may resume after the app restarts. */
  userInitiated?: boolean;
  signal?: AbortSignal;
  onProgress?: (progress: { bytesSent: number; totalBytes: number }) => void;
};

export type GenerateWithMediaResult = {
  title: string;
  markdown: string;
  model: string;
};

export type GenerationFailure = {
  code: string;
  message: string;
};
