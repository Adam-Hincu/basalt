export const JOB_STATUSES = [
  "CREATED",
  "QUEUED",
  "ADMITTED",
  "UPLOAD_READY",
  "UPLOADING",
  "FILE_VERIFYING",
  "FILE_PROCESSING",
  "RUNNING_PRIMARY",
  "RUNNING_FALLBACK",
  "CLEANUP",
  "CLEANUP_RETRYING",
  "SUCCEEDED",
  "FAILED",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const TERMINAL_STATUSES = ["SUCCEEDED", "FAILED"] as const;

export type TerminalStatus = (typeof TERMINAL_STATUSES)[number];

export type BasaltError = {
  code: string;
  message: string;
  retryable: boolean;
  details?: unknown;
};

export type BasaltResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: BasaltError };

export type JobUsage = {
  promptTokens?: number;
  candidatesTokens?: number;
  totalTokens?: number;
  [key: string]: unknown;
};

export type JobResult = {
  text: string;
  model: string;
  usage?: JobUsage;
};

export type JobFile = {
  name?: string;
  uri?: string;
  [key: string]: unknown;
};

export type JobUpload = {
  protocol?: string;
  uploadUrl?: string;
  [key: string]: unknown;
};

export type Job = {
  id: string;
  status: JobStatus;
  createdAt: string;
  updatedAt?: string;
  upload?: JobUpload;
  file?: JobFile;
  model?: string;
  result?: JobResult;
  error?: BasaltError;
  cleanupAttempts?: number;
};

export type ProcessInput = {
  fileUri: string;
  mimeType: string;
  fileName?: string;
  /** What the person calls it. For the Live Activity, never sent. */
  title?: string;
  byteSize: number;
  /** BCP 47. The language of the recording without it. */
  language?: string;
  /** The person's own rules for their notes. */
  instructions?: string;
};

export type CreateJobResponse = {
  id: string;
  status: "CREATED";
  createdAt: string;
};

export type UploadSessionResponse = {
  jobId: string;
  uploadUrl: string;
  protocol: "resumable";
  headers: {
    "X-Goog-Upload-Command": string;
    "X-Goog-Upload-Offset": string;
    [key: string]: string;
  };
};

export type SubmitFileResponse = {
  jobId: string;
  file: { name: string };
  status: "FILE_VERIFYING";
};

export type CancelJobResponse = {
  jobId: string;
  status: JobStatus;
  cancelRequested: true;
};

export type PersistedUpload = {
  url: string;
  offset: number;
  inFlight: boolean;
  headers: Record<string, string>;
};

export type PersistedJob = {
  jobId: string;
  status: JobStatus;
  createdAt: string;
  updatedAt?: string;
  fileUri: string;
  mimeType: string;
  fileName?: string;
  title?: string;
  byteSize: number;
  geminiFileName?: string;
  geminiFileUri?: string;
  upload?: PersistedUpload;
  job?: Job;
};

export function isJobStatus(value: unknown): value is JobStatus {
  return typeof value === "string" && (JOB_STATUSES as readonly string[]).includes(value);
}

export function isTerminalStatus(status: JobStatus): status is TerminalStatus {
  return status === "SUCCEEDED" || status === "FAILED";
}

export function isCleanupStatus(status: JobStatus): boolean {
  return status === "CLEANUP" || status === "CLEANUP_RETRYING";
}

export function isServerOwnedStatus(status: JobStatus): boolean {
  return (
    status === "FILE_VERIFYING" ||
    status === "FILE_PROCESSING" ||
    status === "RUNNING_PRIMARY" ||
    status === "RUNNING_FALLBACK" ||
    isCleanupStatus(status)
  );
}

const JOB_STATUS_RANK: Record<JobStatus, number> = {
  CREATED: 0,
  QUEUED: 1,
  ADMITTED: 2,
  UPLOAD_READY: 3,
  UPLOADING: 4,
  FILE_VERIFYING: 5,
  FILE_PROCESSING: 6,
  RUNNING_PRIMARY: 7,
  RUNNING_FALLBACK: 8,
  CLEANUP: 9,
  CLEANUP_RETRYING: 10,
  SUCCEEDED: 11,
  FAILED: 11,
};

/** Keep local client-ahead progress unless the server has moved forward or finished. */
export function preferJobStatus(local: JobStatus, remote: JobStatus): JobStatus {
  if (isTerminalStatus(remote)) {
    return remote;
  }
  return JOB_STATUS_RANK[remote] >= JOB_STATUS_RANK[local] ? remote : local;
}
