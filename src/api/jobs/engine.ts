import { File } from "expo-file-system";

import {
  isSupportedMime,
  MAX_BYTES,
  PROCESS_WINDOW_MS,
  UPLOAD_WINDOW_MS,
} from "./config";
import { fail, fromUnknown, invalid, isTerminal, ok } from "./error";
import { asString, get, isRecord, post } from "./http";
import { getStored, hydrate, insert, listStored, patch, toPublic } from "./store";
import type { Job, JobError, JobResult, JobStatus, StartJobInput, StoredJob } from "./types";
import { parseUploadSession, uploadToGemini } from "./upload";

const running = new Map<string, Promise<void>>();

const POLL_UPLOAD_MIN = 1_000;
const POLL_UPLOAD_MAX = 5_000;
const POLL_PROCESS_MIN = 2_000;
const POLL_PROCESS_MAX = 15_000;

export async function startJob(input: StartJobInput): Promise<JobResult<Job>> {
  await hydrate();

  const prepared = prepare(input);
  if (!prepared.ok) {
    return prepared;
  }

  const existing = getStored(prepared.data.clientRequestId);
  if (existing) {
    void ensureRunning(existing.clientRequestId);
    return ok(toPublic(existing));
  }

  const created = await insert(prepared.data);
  void ensureRunning(created.clientRequestId);
  return ok(toPublic(created));
}

export async function resumeAll(): Promise<void> {
  await hydrate();
  const jobs = listStored().filter((job) => !isTerminal(job.status));
  await Promise.all(jobs.map((job) => ensureRunning(job.clientRequestId)));
}

export function ensureRunning(id: string): Promise<void> {
  const current = running.get(id);
  if (current) {
    return current;
  }
  const work = run(id).finally(() => {
    running.delete(id);
  });
  running.set(id, work);
  return work;
}

function prepare(input: StartJobInput): JobResult<StoredJob> {
  if (typeof input.uri !== "string" || !input.uri.startsWith("file:")) {
    return invalid("uri must be a file:// path");
  }
  if (typeof input.mimeType !== "string" || !isSupportedMime(input.mimeType)) {
    return fail({
      code: "unsupported-media",
      message: `Unsupported MIME type '${String(input.mimeType)}'`,
    });
  }

  let file: File;
  try {
    file = new File(input.uri);
  } catch (cause) {
    return fail(fromUnknown(cause, "io"));
  }
  if (!file.exists) {
    return fail({
      code: "not-found",
      message: `File does not exist at '${input.uri}'`,
    });
  }

  const size = typeof file.size === "number" && file.size > 0 ? file.size : input.byteSize;
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
    return invalid("byteSize must be a positive number");
  }
  if (size > MAX_BYTES) {
    return fail({
      code: "payload-too-large",
      message: `File exceeds the 2GB limit (${size} bytes)`,
    });
  }

  const now = Date.now();
  const clientRequestId =
    typeof input.clientRequestId === "string" && input.clientRequestId.trim().length > 0
      ? input.clientRequestId.trim()
      : createId();
  const displayName =
    typeof input.displayName === "string" && input.displayName.trim().length > 0
      ? input.displayName.trim()
      : file.name || "recording";

  return ok({
    clientRequestId,
    jobId: null,
    status: "queued",
    mimeType: input.mimeType,
    byteSize: size,
    displayName,
    instruction:
      typeof input.instruction === "string" && input.instruction.trim().length > 0
        ? input.instruction.trim()
        : undefined,
    fileUri: file.uri,
    createdAt: now,
    updatedAt: now,
  });
}

async function run(id: string): Promise<void> {
  let uploadDelay = POLL_UPLOAD_MIN;
  let processDelay = POLL_PROCESS_MIN;

  while (true) {
    const job = getStored(id);
    if (!job || isTerminal(job.status)) {
      return;
    }

    try {
      const outcome = await step(job);
      if (outcome === "done") {
        return;
      }
      if (outcome === "upload") {
        uploadDelay = Math.min(POLL_UPLOAD_MAX, Math.round(uploadDelay * 1.5));
        await sleep(uploadDelay);
        continue;
      }
      if (outcome === "process") {
        processDelay = Math.min(POLL_PROCESS_MAX, Math.round(processDelay * 1.5));
        await sleep(processDelay);
        continue;
      }
      uploadDelay = POLL_UPLOAD_MIN;
      processDelay = POLL_PROCESS_MIN;
    } catch (cause) {
      const error = fromUnknown(cause, "server");
      if (error.code === "network" || error.code === "timeout" || error.code === "rate-limited") {
        await sleep(processDelay);
        processDelay = Math.min(POLL_PROCESS_MAX, Math.round(processDelay * 1.5));
        continue;
      }
      await markFailed(id, error);
      return;
    }
  }
}

type Step = "again" | "upload" | "process" | "done";

async function step(job: StoredJob): Promise<Step> {
  if (!job.jobId) {
    const created = await createRemote(job);
    return created ? "again" : "upload";
  }

  const remote = await refresh(job);
  if (remote.status === "completed" || remote.status === "failed") {
    return "done";
  }
  if (remote.expired) {
    await markFailed(job.clientRequestId, {
      code: "upload-expired",
      message: "The Gemini upload window expired (~3 hours)",
    });
    return "done";
  }
  if (remote.status === "processing") {
    if (Date.now() - job.createdAt > PROCESS_WINDOW_MS) {
      await markFailed(job.clientRequestId, {
        code: "timeout",
        message: "Timed out waiting for the server to finish",
      });
      return "done";
    }
    return "process";
  }
  if (remote.status === "queued") {
    return "upload";
  }

  const current = getStored(job.clientRequestId);
  if (!current) {
    return "done";
  }

  if (!current.fileId) {
    const session = current.upload ?? remote.upload;
    if (!session) {
      return "upload";
    }
    await patch(current.clientRequestId, (next) => ({
      ...next,
      status: "awaiting_upload",
      upload: session,
      uploadExpiresAt: next.uploadExpiresAt ?? Date.now() + UPLOAD_WINDOW_MS,
      uploadStartedAt: Date.now(),
    }));
    let lastProgress = 0;
    const uploaded = await uploadToGemini({
      fileUri: current.fileUri,
      byteSize: current.byteSize,
      session,
      mimeType: current.mimeType,
      onProgress: (progress) => {
        const now = Date.now();
        if (now - lastProgress < 500 && progress.bytesSent < progress.totalBytes) {
          return;
        }
        lastProgress = now;
        void patch(current.clientRequestId, (next) => ({
          ...next,
          progress,
        }));
      },
    });
    if (!uploaded.ok) {
      if (uploaded.error.code === "network" || uploaded.error.code === "timeout") {
        return "upload";
      }
      throw uploaded.error;
    }
    await patch(current.clientRequestId, (next) => ({
      ...next,
      fileId: uploaded.data,
      progress: { bytesSent: next.byteSize, totalBytes: next.byteSize },
    }));
  }

  const withFile = getStored(job.clientRequestId);
  if (!withFile?.fileId) {
    return "again";
  }
  if (!withFile.reported) {
    await reportUploaded(withFile);
  }
  return "process";
}

async function createRemote(job: StoredJob): Promise<boolean> {
  const response = await post<Record<string, unknown>>("/api/jobs", {
    mimeType: job.mimeType,
    byteSize: job.byteSize,
    displayName: job.displayName,
    clientRequestId: job.clientRequestId,
    instruction: job.instruction,
  });
  if (!response.ok) {
    if (retryable(response.error)) {
      return false;
    }
    throw response.error;
  }

  const jobId =
    asString(isRecord(response.data.json) ? response.data.json.jobId : undefined) ??
    asString(isRecord(response.data.json) ? response.data.json.id : undefined);
  if (!jobId) {
    throw {
      code: "server" as const,
      message: "Create job did not return a jobId",
    } satisfies JobError;
  }

  const status = readStatus(response.data.json) ?? "queued";
  await patch(job.clientRequestId, (next) => ({
    ...next,
    jobId,
    status: status === "failed" || status === "completed" ? status : "queued",
  }));
  return true;
}

async function refresh(job: StoredJob): Promise<{
  status: JobStatus;
  upload?: StoredJob["upload"];
  expired: boolean;
}> {
  if (!job.jobId) {
    return { status: "queued", expired: false };
  }

  const snapshot = await get<Record<string, unknown>>(`/api/jobs/${job.jobId}`);
  if (!snapshot.ok) {
    if (snapshot.error.code === "not-found") {
      throw snapshot.error;
    }
    if (retryable(snapshot.error)) {
      return { status: job.status, expired: false };
    }
    throw snapshot.error;
  }

  const json = snapshot.data.json;
  const status = readStatus(json) ?? (snapshot.data.http === 202 ? "queued" : job.status);
  const error = readRemoteError(json);
  const result = readResult(json);
  let upload = parseUploadSession(json);

  if ((status === "queued" || status === "awaiting_upload") && !upload) {
    const session = await get<Record<string, unknown>>(`/api/jobs/${job.jobId}/upload-url`);
    if (session.ok) {
      upload = parseUploadSession(session.data.json);
    } else if (!retryable(session.error) && session.error.code !== "not-found") {
      throw session.error;
    }
  }

  const nextStatus: JobStatus =
    status === "completed" || status === "failed"
      ? status
      : status === "processing"
        ? "processing"
        : upload
          ? "awaiting_upload"
          : "queued";

  await patch(job.clientRequestId, (next) => ({
    ...next,
    status: nextStatus,
    upload: upload ?? next.upload,
    uploadExpiresAt:
      upload && !next.uploadExpiresAt ? Date.now() + UPLOAD_WINDOW_MS : next.uploadExpiresAt,
    result: result ?? next.result,
    error: nextStatus === "failed" ? (error ?? next.error) : next.error,
    reported: next.reported || nextStatus === "processing" || nextStatus === "completed",
  }));

  const expired =
    (nextStatus === "queued" || nextStatus === "awaiting_upload") &&
    (job.uploadExpiresAt != null
      ? Date.now() > job.uploadExpiresAt
      : Date.now() - job.createdAt > UPLOAD_WINDOW_MS);

  return { status: nextStatus, upload: upload ?? job.upload, expired };
}

async function reportUploaded(job: StoredJob): Promise<void> {
  if (!job.jobId || !job.fileId) {
    return;
  }
  const response = await post(`/api/jobs/${job.jobId}/uploaded`, { fileId: job.fileId });
  if (!response.ok) {
    if (response.error.code === "conflict") {
      await patch(job.clientRequestId, (next) => ({
        ...next,
        status: next.status === "completed" || next.status === "failed" ? next.status : "processing",
        reported: true,
      }));
      return;
    }
    if (retryable(response.error)) {
      return;
    }
    throw response.error;
  }

  const status = readStatus(response.data.json);
  await patch(job.clientRequestId, (next) => ({
    ...next,
    status: status === "failed" || status === "completed" ? status : "processing",
    reported: true,
  }));
}

async function markFailed(id: string, error: JobError): Promise<void> {
  await patch(id, (job) => ({
    ...job,
    status: "failed",
    error,
  }));
}

function readStatus(json: unknown): JobStatus | null {
  const value = isRecord(json) ? asString(json.status) : undefined;
  if (
    value === "queued" ||
    value === "awaiting_upload" ||
    value === "processing" ||
    value === "completed" ||
    value === "failed"
  ) {
    return value;
  }
  return null;
}

function readResult(json: unknown): StoredJob["result"] | undefined {
  if (!isRecord(json) || !isRecord(json.result)) {
    return undefined;
  }
  const text = asString(json.result.text);
  const model = asString(json.result.model);
  if (!text || !model) {
    return undefined;
  }
  return { text, model };
}

function readRemoteError(json: unknown): JobError | undefined {
  if (!isRecord(json) || !isRecord(json.error)) {
    return undefined;
  }
  const message = asString(json.error.message) ?? "Job failed";
  return {
    code: "failed",
    message,
  };
}

function retryable(error: JobError): boolean {
  return (
    error.code === "network" ||
    error.code === "timeout" ||
    error.code === "rate-limited" ||
    error.code === "server"
  );
}

function createId(): string {
  const cryptoRef = globalThis.crypto as Crypto | undefined;
  if (cryptoRef && typeof cryptoRef.randomUUID === "function") {
    return cryptoRef.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (token) => {
    const random = (Math.random() * 16) | 0;
    const value = token === "x" ? random : (random & 0x3) | 0x8;
    return value.toString(16);
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
