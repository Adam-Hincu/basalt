import { File } from "expo-file-system";

import { jobOptions } from "@/api/preferences";

import { beginWork, bindJob, isCancelled, isHalted, isJobHalted } from "./cancel-state";
import { isAllowedMimeType, MAX_BYTES, preferredMimeType, readConfig } from "./config";
import { error, fail, failedJob, fromUnknown, invalid, ok } from "./error";
import {
  cancelJob,
  createJob,
  createUploadSession,
  getJob,
  pollJob,
  submitFile,
} from "./jobs";
import { jobChanged } from "./notify";
import { loadPersisted, mergeJob, savePersisted, sameSource, snapshotFromInput } from "./persist";
import type { BasaltError, BasaltResult, Job, JobStatus, PersistedJob, ProcessInput } from "./types";
import { isServerOwnedStatus, isTerminalStatus } from "./types";
import { uploadGeminiFile } from "./upload";

type ActiveWork = {
  jobId: string;
  fileUri: string;
  promise: Promise<BasaltResult<Job>>;
};

let active: ActiveWork | null = null;
let queue: Promise<unknown> = Promise.resolve();
let lastDebugKey = "";

export function process(input: ProcessInput): Promise<BasaltResult<Job>> {
  const next = queue.then(() => runProcess(input), () => runProcess(input));
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next.then(
    (result) => result,
    (cause) => fail(fromUnknown(cause)),
  );
}

export { isCancelled };

export function currentJobId(): string | undefined {
  const jobId = active?.jobId;
  if (jobId && jobId !== "pending") {
    return jobId;
  }
  const stored = loadPersisted();
  return stored.ok && stored.data ? stored.data.jobId : undefined;
}

export function dropActive(): void {
  active = null;
  queue = Promise.resolve();
}

/** Resume a stored in-flight job after launch or foreground. */
export function resumePersisted(): Promise<BasaltResult<Job> | null> {
  const next = queue.then(() => runResume(), () => runResume());
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next.then(
    (result) => result,
    (cause) => fail(fromUnknown(cause)),
  );
}

async function runProcess(input: ProcessInput): Promise<BasaltResult<Job>> {
  const checked = validateInput(input);
  if (!checked.ok) {
    return checked;
  }

  if (active) {
    if (active.fileUri === checked.data.fileUri) {
      return active.promise;
    }
    return fail(
      error("JOB_CONFLICT", "Another Basalt job is already running on this device", false, {
        jobId: active.jobId,
      }),
    );
  }

  const stored = loadPersisted();
  if (!stored.ok) {
    return stored;
  }

  if (stored.data && !isTerminalStatus(stored.data.status)) {
    if (!sameSource(stored.data, checked.data)) {
      return fail(
        error("JOB_CONFLICT", "An active job already exists for a different file", false, {
          jobId: stored.data.jobId,
          status: stored.data.status,
        }),
      );
    }
    bindJob(stored.data.jobId, beginWork());
    return track(stored.data, () => advance(stored.data as PersistedJob));
  }

  return track(checked.data, () => createAndAdvance(checked.data, beginWork()));
}

async function runResume(): Promise<BasaltResult<Job> | null> {
  if (isCancelled()) {
    return null;
  }
  if (active) {
    return active.promise;
  }

  const stored = loadPersisted();
  if (!stored.ok) {
    return stored;
  }
  if (!stored.data || isTerminalStatus(stored.data.status)) {
    return null;
  }

  bindJob(stored.data.jobId, beginWork());
  return track(stored.data, () => advance(stored.data as PersistedJob));
}

function track(
  source: { jobId?: string; fileUri: string },
  work: () => Promise<BasaltResult<Job>>,
): Promise<BasaltResult<Job>> {
  const promise = work().finally(() => {
    if (active?.promise === promise) {
      active = null;
    }
    jobChanged();
  });
  active = {
    jobId: source.jobId ?? "pending",
    fileUri: source.fileUri,
    promise,
  };
  return promise;
}

async function createAndAdvance(input: ProcessInput, token: number): Promise<BasaltResult<Job>> {
  const created = await createJob(jobOptions());
  if (!created.ok) {
    return created;
  }

  const job: Job = {
    id: created.data.id,
    status: created.data.status,
    createdAt: created.data.createdAt,
  };
  bindJob(job.id, token);
  if (isHalted(token)) {
    void cancelJob(job.id, "user-stop");
    return fail(error("CANCELLED", "Job was cancelled", false, { jobId: job.id }));
  }
  if (active) {
    active.jobId = job.id;
  }

  const stored = persist(snapshotFromInput(input, job));
  if (!stored.ok) {
    return stored;
  }

  return advance(stored.data);
}

async function advance(snapshot: PersistedJob): Promise<BasaltResult<Job>> {
  const halted = stoppedResult(snapshot.jobId);
  if (halted) {
    return halted;
  }

  const latest = await refresh(snapshot);
  if (!latest.ok) {
    return latest;
  }
  snapshot = latest.data.snapshot;

  const stopped = stoppedResult(snapshot.jobId);
  if (stopped) {
    return stopped;
  }

  if (isTerminalStatus(snapshot.status)) {
    return finish(latest.data.job);
  }

  if (snapshot.status === "CREATED" || snapshot.status === "QUEUED" || snapshot.status === "ADMITTED") {
    const ready = await waitFor(snapshot, (status) => {
      return status === "UPLOAD_READY" || isTerminalStatus(status);
    });
    if (!ready.ok) {
      return ready;
    }
    const readyStopped = stoppedResult(snapshot.jobId);
    if (readyStopped) {
      return readyStopped;
    }
    snapshot = ready.data.snapshot;
    if (isTerminalStatus(snapshot.status)) {
      return finish(ready.data.job);
    }
  }

  if (snapshot.status === "UPLOAD_READY" || snapshot.status === "UPLOADING") {
    const uploaded = await ensureUploaded(snapshot);
    if (!uploaded.ok) {
      return uploaded;
    }
    const uploadStopped = stoppedResult(snapshot.jobId);
    if (uploadStopped) {
      return uploadStopped;
    }
    snapshot = uploaded.data;
    if (isTerminalStatus(snapshot.status)) {
      return snapshot.job ? finish(snapshot.job) : await finishFromRefresh(snapshot);
    }
  }

  if (isServerOwnedStatus(snapshot.status)) {
    const done = await waitFor(snapshot, isTerminalStatus);
    if (!done.ok) {
      return done;
    }
    return finish(done.data.job);
  }

  return fail(
    error("PROTOCOL", `Unexpected job status '${snapshot.status}'`, false, { jobId: snapshot.jobId }),
  );
}

async function finishFromRefresh(snapshot: PersistedJob): Promise<BasaltResult<Job>> {
  const latest = await refresh(snapshot);
  if (!latest.ok) {
    return latest;
  }
  return finish(latest.data.job);
}

async function refresh(
  snapshot: PersistedJob,
): Promise<BasaltResult<{ snapshot: PersistedJob; job: Job }>> {
  const job = await getJob(snapshot.jobId);
  if (!job.ok) {
    return sealOrReturn(snapshot, job);
  }
  const next = persist(mergeJob(snapshot, job.data));
  if (!next.ok) {
    return next;
  }
  return ok({ snapshot: next.data, job: next.data.job ?? job.data });
}

async function waitFor(
  snapshot: PersistedJob,
  done: (status: JobStatus) => boolean,
): Promise<BasaltResult<{ snapshot: PersistedJob; job: Job }>> {
  const job = await pollJob(snapshot.jobId, done, {
    persist: (latest) => {
      if (isJobHalted(snapshot.jobId)) {
        return;
      }
      if (latest.status === snapshot.status && latest.updatedAt === snapshot.updatedAt) {
        snapshot = mergeJob(snapshot, latest);
        return;
      }
      snapshot = mergeJob(snapshot, latest);
      persist(snapshot);
    },
    isCancelled: () => isJobHalted(snapshot.jobId),
  });
  if (!job.ok) {
    return sealOrReturn(snapshot, job);
  }
  const next = persist(mergeJob(snapshot, job.data));
  if (!next.ok) {
    return next;
  }
  return ok({ snapshot: next.data, job: next.data.job ?? job.data });
}

async function openSession(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  if (snapshot.upload) {
    if (snapshot.status === "UPLOADING") {
      return ok(snapshot);
    }
    return persist({ ...snapshot, status: "UPLOADING" });
  }

  const session = await createUploadSession(snapshot.jobId, {
    byteSize: snapshot.byteSize,
    mimeType: snapshot.mimeType,
    fileName: snapshot.fileName,
  });
  if (!session.ok) {
    if (session.error.code === "JOB_CONFLICT") {
      const latest = await refresh(snapshot);
      if (!latest.ok) {
        return latest;
      }
      return ok(latest.data.snapshot);
    }
    return sealOrReturn(snapshot, session);
  }

  return persist({
    ...snapshot,
    status: "UPLOADING",
    upload: {
      url: session.data.uploadUrl,
      offset: Number(session.data.headers["X-Goog-Upload-Offset"] ?? 0) || 0,
      inFlight: false,
      headers: { ...session.data.headers },
    },
  });
}

async function ensureUploaded(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  if (snapshot.geminiFileName || snapshot.geminiFileUri) {
    return submitUploaded(snapshot);
  }

  if (!snapshot.upload) {
    const latest = await refresh(snapshot);
    if (!latest.ok) {
      return latest;
    }
    snapshot = latest.data.snapshot;
    if (snapshot.geminiFileName || snapshot.geminiFileUri) {
      return submitUploaded(snapshot);
    }
    if (!snapshot.upload && snapshot.status === "UPLOAD_READY") {
      const session = await openSession(snapshot);
      if (!session.ok) {
        return session;
      }
      snapshot = session.data;
    } else if (!snapshot.upload && (isServerOwnedStatus(snapshot.status) || isTerminalStatus(snapshot.status))) {
      return ok(snapshot);
    } else if (!snapshot.upload) {
      return sealFailure(
        snapshot,
        error("UPLOAD", "Job is uploading but no Gemini session is stored", false, {
          jobId: snapshot.jobId,
        }),
      );
    }
  }

  const uploaded = await uploadGeminiFile(snapshot);
  if (!uploaded.ok) {
    return sealOrReturn(snapshot, uploaded);
  }

  return submitUploaded(uploaded.data.snapshot);
}

async function submitUploaded(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  const body = snapshot.geminiFileName
    ? { name: snapshot.geminiFileName }
    : snapshot.geminiFileUri
      ? { uri: snapshot.geminiFileUri }
      : null;
  if (!body) {
    return sealFailure(snapshot, error("UPLOAD", "Gemini file name is missing"));
  }

  const submitted = await submitFile(snapshot.jobId, body);
  if (!submitted.ok) {
    if (submitted.error.code !== "JOB_CONFLICT") {
      return sealOrReturn(snapshot, submitted);
    }
    const latest = await refresh(snapshot);
    if (!latest.ok) {
      return latest;
    }
    return ok(latest.data.snapshot);
  }

  return persist({
    ...snapshot,
    status: submitted.data.status,
    geminiFileName: submitted.data.file.name,
    job: {
      id: snapshot.jobId,
      status: submitted.data.status,
      createdAt: snapshot.createdAt,
      file: submitted.data.file,
    },
  });
}

function finish(job: Job): BasaltResult<Job> {
  const stored = loadPersisted();
  if (stored.ok && stored.data) {
    persist(mergeJob(stored.data, job));
  }
  if (job.status === "FAILED") {
    return failedJob(job);
  }
  return ok(job);
}

function persist(snapshot: PersistedJob): BasaltResult<PersistedJob> {
  if (isJobHalted(snapshot.jobId)) {
    return ok(snapshot);
  }
  const saved = savePersisted(snapshot);
  if (saved.ok) {
    debug(saved.data.jobId, saved.data.status);
  }
  jobChanged();
  return saved;
}

function validateInput(input: ProcessInput): BasaltResult<ProcessInput> {
  const config = readConfig();
  if (!config.ok) {
    return config;
  }
  if (typeof input.fileUri !== "string" || input.fileUri.trim().length === 0) {
    return invalid("fileUri is required");
  }
  if (typeof input.mimeType !== "string" || input.mimeType.trim().length === 0) {
    return invalid("mimeType is required");
  }
  if (typeof input.byteSize !== "number" || !Number.isFinite(input.byteSize) || input.byteSize <= 0) {
    return invalid("byteSize must be a positive number");
  }
  if (input.byteSize > MAX_BYTES) {
    return invalid("File exceeds the 2GB limit", { byteSize: input.byteSize });
  }
  if (input.fileName != null && typeof input.fileName !== "string") {
    return invalid("fileName must be a string");
  }

  const mimeType = preferredMimeType(input.mimeType, input.fileName);
  if (!isAllowedMimeType(mimeType)) {
    return fail(
      error(
        "UNSUPPORTED_MEDIA",
        `Unsupported media type: ${mimeType}. Only audio files are accepted.`,
        false,
        { mimeType },
      ),
    );
  }

  try {
    const file = new File(input.fileUri);
    if (!file.exists) {
      return fail(error("NOT_FOUND", "Source file does not exist", false, { fileUri: input.fileUri }));
    }
    if (file.size > 0 && file.size !== input.byteSize) {
      return invalid("byteSize does not match the source file", {
        expected: input.byteSize,
        actual: file.size,
      });
    }
  } catch (cause) {
    return fail(fromUnknown(cause, "Could not read the source file"));
  }

  return ok({
    fileUri: input.fileUri,
    mimeType,
    fileName: input.fileName,
    byteSize: input.byteSize,
  });
}

async function sealFailure(snapshot: PersistedJob, cause: BasaltError): Promise<BasaltResult<never>> {
  const updatedAt = new Date().toISOString();
  const job: Job = {
    id: snapshot.jobId,
    status: "FAILED",
    createdAt: snapshot.createdAt,
    updatedAt,
    error: cause,
  };
  persist({
    ...snapshot,
    status: "FAILED",
    updatedAt,
    job,
  });
  if (cause.code !== "JOB_NOT_FOUND") {
    void cancelJob(snapshot.jobId, cause.message);
  }
  return fail(cause);
}

function sealOrReturn<T>(snapshot: PersistedJob, result: BasaltResult<T>): BasaltResult<T> | Promise<BasaltResult<never>> {
  if (result.ok || !shouldSeal(result.error)) {
    return result;
  }
  return sealFailure(snapshot, result.error);
}

function shouldSeal(cause: BasaltError): boolean {
  if (cause.retryable || cause.code === "JOB_CONFLICT" || cause.code === "CANCELLED") {
    return false;
  }
  if (
    cause.code === "UNSUPPORTED_MEDIA" ||
    cause.code === "INVALID_REQUEST" ||
    cause.code === "FILE_INVALID" ||
    cause.code === "NOT_FOUND" ||
    cause.code === "UPLOAD" ||
    cause.code === "JOB_NOT_FOUND"
  ) {
    return true;
  }
  const status = httpStatus(cause.details);
  return status === 400 || status === 404 || status === 413 || status === 415 || status === 422;
}

function httpStatus(details: unknown): number | null {
  if (typeof details !== "object" || details === null || !("status" in details)) {
    return null;
  }
  const status = (details as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

function stoppedResult(jobId?: string): BasaltResult<never> | null {
  if (!isJobHalted(jobId)) {
    return null;
  }
  return fail(error("CANCELLED", "Job was cancelled", false, jobId ? { jobId } : undefined));
}

function debug(jobId: string, status: string) {
  if (!__DEV__) {
    return;
  }
  const key = `${jobId}:${status}`;
  if (key === lastDebugKey) {
    return;
  }
  lastDebugKey = key;
  console.log(`[basalt-api] ${jobId} ${status}`);
}
