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

export type ProcessProgress = {
  bytesSent: number;
  totalBytes: number;
};

export type ProcessInput = {
  fileUri: string;
  mimeType: string;
  fileName?: string;
  byteSize: number;
  onStatus?: (status: JobStatus) => void;
  onUploadProgress?: (progress: ProcessProgress) => void;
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
  byteSize: number;
  geminiFileName?: string;
  geminiFileUri?: string;
  upload?: PersistedUpload;
  job?: Job;
};

export const PENDING_JOB_ID = "pending";

export function isPendingJob(snapshot: { jobId: string }): boolean {
  return snapshot.jobId === PENDING_JOB_ID;
}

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

export function isQueuedStatus(status: JobStatus): boolean {
  return status === "CREATED" || status === "QUEUED" || status === "ADMITTED";
}

export function jobStatusRank(status: JobStatus): number {
  switch (status) {
    case "CREATED":
      return 1;
    case "QUEUED":
      return 2;
    case "ADMITTED":
      return 3;
    case "UPLOAD_READY":
      return 4;
    case "UPLOADING":
      return 5;
    case "FILE_VERIFYING":
      return 6;
    case "FILE_PROCESSING":
      return 7;
    case "RUNNING_PRIMARY":
      return 8;
    case "RUNNING_FALLBACK":
      return 9;
    case "CLEANUP":
    case "CLEANUP_RETRYING":
      return 10;
    case "SUCCEEDED":
    case "FAILED":
      return 11;
    default:
      return 0;
  }
}

export function preferJobStatus(current: JobStatus, incoming: JobStatus): JobStatus {
  if (isTerminalStatus(incoming)) {
    return incoming;
  }
  return jobStatusRank(incoming) >= jobStatusRank(current) ? incoming : current;
}
