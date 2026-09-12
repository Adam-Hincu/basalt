export const AUDIO_MIME_TYPES = [
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/aac",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/flac",
  "audio/ogg",
  "audio/webm",
  "audio/3gpp",
] as const;

export type AudioMimeType = (typeof AUDIO_MIME_TYPES)[number];

export const JOB_STATUSES = [
  "queued",
  "awaiting_upload",
  "uploaded",
  "processing",
  "succeeded",
  "failed",
  "cancelled",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export type JobError = {
  code: string;
  message: string;
  details?: unknown;
  stack?: string;
};

export type Notes = {
  title: string;
  markdown: string;
};

export type JobUpload = {
  url: string | null;
  headers: Record<string, string>;
  expiresAt: string;
};

export type Job = {
  id: string;
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
  input: {
    byteSize: number;
    mimeType: string;
  };
  upload: JobUpload | null;
  output: Notes | null;
  error: JobError | null;
  queue: { reason: string } | null;
  pollAfterMs: number;
};

export type Session = {
  id: string;
  token: string;
  expiresAt: string;
};

export type Health = {
  ok: true;
  geminiWired: boolean;
};

export type AudioInput = {
  mimeType: string;
  bytes?: Uint8Array;
  uri?: string;
};

export type InputOptions = {
  signal?: AbortSignal;
  idempotencyKey?: string;
};

export type OutputOptions = {
  signal?: AbortSignal;
  onJob?: (job: Job) => void;
};

export type ServerErrorCode =
  | "config"
  | "invalid-input"
  | "unauthorized"
  | "network"
  | "timeout"
  | "http"
  | "upload"
  | "job-failed"
  | "cancelled"
  | "aborted";

export type ServerError = {
  code: ServerErrorCode;
  message: string;
  status?: number;
  requestId?: string;
  jobId?: string;
  serverCode?: string;
  details?: unknown;
  cause?: unknown;
};

export type ServerResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: ServerError };
