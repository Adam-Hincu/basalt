import { POLL_MAX_MS, POLL_MIN_MS } from "./config";
import { error, fail, ok } from "./error";
import { apiRequest } from "./http";
import type {
  BasaltResult,
  CancelJobResponse,
  CreateJobResponse,
  Job,
  JobStatus,
  SubmitFileResponse,
  UploadSessionResponse,
} from "./types";
import { isJobStatus } from "./types";

export function createJob(
  options: { language?: string; instructions?: string } = {},
): Promise<BasaltResult<CreateJobResponse>> {
  return apiRequest<CreateJobResponse>({
    path: "/api/jobs",
    method: "POST",
    body: { ...options },
    retry: false,
  }).then((result) => {
    if (!result.ok) {
      return result;
    }
    if (typeof result.data.id !== "string" || result.data.status !== "CREATED") {
      return fail(error("PROTOCOL", "Create job response was invalid"));
    }
    return result;
  });
}

export function getJob(id: string): Promise<BasaltResult<Job>> {
  return apiRequest<Job>({
    path: `/api/jobs/${encodeURIComponent(id)}`,
  }).then((result) => {
    if (!result.ok) {
      return result;
    }
    return readJob(result.data);
  });
}

export function createUploadSession(
  id: string,
  input: { byteSize: number; mimeType: string; fileName?: string },
): Promise<BasaltResult<UploadSessionResponse>> {
  return apiRequest<UploadSessionResponse>({
    path: `/api/jobs/${encodeURIComponent(id)}/upload-session`,
    method: "POST",
    body: {
      byteSize: input.byteSize,
      mimeType: input.mimeType,
      fileName: input.fileName,
    },
  }).then((result) => {
    if (!result.ok) {
      return result;
    }
    const data = result.data;
    if (
      typeof data.jobId !== "string" ||
      typeof data.uploadUrl !== "string" ||
      data.protocol !== "resumable" ||
      typeof data.headers !== "object" ||
      data.headers === null
    ) {
      return fail(error("PROTOCOL", "Upload session response was invalid"));
    }
    return ok(data);
  });
}

export function submitFile(
  id: string,
  file: { name: string } | { uri: string },
): Promise<BasaltResult<SubmitFileResponse>> {
  return apiRequest<SubmitFileResponse>({
    path: `/api/jobs/${encodeURIComponent(id)}/file`,
    method: "POST",
    body: file,
  }).then((result) => {
    if (!result.ok) {
      return result;
    }
    if (result.data.status !== "FILE_VERIFYING") {
      return fail(error("PROTOCOL", "File submit response was invalid"));
    }
    return result;
  });
}

export function cancelJob(
  id: string,
  reason?: string,
): Promise<BasaltResult<CancelJobResponse>> {
  return apiRequest<CancelJobResponse>({
    path: `/api/jobs/${encodeURIComponent(id)}/cancel`,
    method: "POST",
    body: reason ? { reason } : {},
  });
}

export async function pollJob(
  id: string,
  done: (status: JobStatus) => boolean,
  options?: { persist?: (job: Job) => void; isCancelled?: () => boolean },
): Promise<BasaltResult<Job>> {
  let delay = POLL_MIN_MS;
  for (;;) {
    if (options?.isCancelled?.()) {
      return fail(error("CANCELLED", "Job was cancelled", false, { jobId: id }));
    }

    const job = await getJob(id);
    if (!job.ok) {
      if (job.error.retryable) {
        await sleep(delay);
        delay = nextDelay(delay);
        continue;
      }
      return job;
    }

    options?.persist?.(job.data);
    if (done(job.data.status)) {
      return job;
    }

    await sleep(delay + Math.floor(Math.random() * 200));
    delay = nextDelay(delay);
  }
}

function readJob(value: Job): BasaltResult<Job> {
  if (typeof value.id !== "string" || !isJobStatus(value.status)) {
    return fail(error("PROTOCOL", "Job response was invalid"));
  }
  return ok(value);
}

function nextDelay(delay: number): number {
  return Math.min(POLL_MAX_MS, Math.round(delay * 1.6));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
