export type JobStatus =
  | "queued"
  | "awaiting_upload"
  | "processing"
  | "completed"
  | "failed";

export type JobErrorCode =
  | "invalid-input"
  | "unauthorized"
  | "not-found"
  | "conflict"
  | "unsupported-media"
  | "payload-too-large"
  | "upload-expired"
  | "rate-limited"
  | "network"
  | "timeout"
  | "io"
  | "server"
  | "failed"
  | "misconfigured";

export type JobError = {
  code: JobErrorCode;
  message: string;
  http?: number;
  cause?: unknown;
};

export type JobResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: JobError };

export type JobResultPayload = {
  text: string;
  model: string;
};

export type JobProgress = {
  bytesSent: number;
  totalBytes: number;
};

export type StartJobInput = {
  /** Local `file://` URI. Bytes are uploaded to Gemini, never to Vercel. */
  uri: string;
  mimeType: string;
  byteSize?: number;
  displayName?: string;
  instruction?: string;
  /** Stable idempotency key. Generated when omitted. */
  clientRequestId?: string;
};

export type Job = {
  clientRequestId: string;
  jobId: string | null;
  status: JobStatus;
  mimeType: string;
  byteSize: number;
  displayName: string;
  instruction?: string;
  fileUri: string;
  fileId?: string;
  result?: JobResultPayload;
  error?: JobError;
  progress?: JobProgress;
  createdAt: number;
  updatedAt: number;
};

export type JobUploadSession = {
  url: string;
  headers: Record<string, string>;
};

export type StoredJob = Job & {
  upload?: JobUploadSession;
  uploadExpiresAt?: number;
  uploadStartedAt?: number;
  reported?: boolean;
};

export type Unsubscribe = () => void;
