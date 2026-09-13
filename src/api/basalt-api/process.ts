import { File } from "expo-file-system";

import { endBackgroundWork, startBackgroundWork } from "./background";
import { MAX_BYTES, preferredMimeType, readConfig } from "./config";
import { error, fail, failedJob, fromUnknown, invalid, ok } from "./error";
import {
  cancelJob,
  createJob,
  createUploadSession,
  getJob,
  pollJob,
  submitFile,
} from "./jobs";
import { emitStatus, jobChanged, setProcessListeners } from "./notify";
import {
  clearPersisted,
  loadPersisted,
  mergeJob,
  savePersisted,
  sameSource,
  snapshotFromInput,
} from "./persist";
import { delay } from "./runtime";
import type { BasaltResult, Job, JobStatus, PersistedJob, ProcessInput } from "./types";
import {
  PENDING_JOB_ID,
  isPendingJob,
  isQueuedStatus,
  isServerOwnedStatus,
  isTerminalStatus,
} from "./types";
import { uploadGeminiFile } from "./upload";

type ActiveWork = {
  jobId: string;
  fileUri: string;
  fileName?: string;
  byteSize: number;
  promise: Promise<BasaltResult<Job>>;
};

let active: ActiveWork | null = null;
let queue: Promise<unknown> = Promise.resolve();

export function process(input: ProcessInput): Promise<BasaltResult<Job>> {
  const checked = validateInput(input);
  if (!checked.ok) {
    return Promise.resolve(checked);
  }
  if (!active) {
    startBackgroundWork("user");
  }

  const stored = loadPersisted();
  const resumeId =
    stored.ok && stored.data && !isPendingJob(stored.data) && !isTerminalStatus(stored.data.status)
      ? stored.data.jobId
      : null;
  return enqueue(() => runProcess(checked.data, resumeId)).then(
    settleBackground,
    (cause) => {
      endBackgroundWork(false);
      return fail(fromUnknown(cause));
    },
  );
}

/** Resume a stored in-flight job after launch, foreground, or a background tick. */
export function resumePersisted(): Promise<BasaltResult<Job> | null> {
  const stored = loadPersisted();
  const inflight = stored.ok && stored.data != null && !isTerminalStatus(stored.data.status);
  if (!active && inflight) {
    startBackgroundWork("resume");
  }
  return enqueue(runResume).then(
    (result) => {
      if (result == null) {
        endBackgroundWork(false);
        return null;
      }
      return settleBackground(result);
    },
    (cause) => {
      endBackgroundWork(false);
      return fail(fromUnknown(cause));
    },
  );
}

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  const next = queue.then(work, work);
  queue = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

async function runProcess(input: ProcessInput, resumeId: string | null): Promise<BasaltResult<Job>> {
  setProcessListeners({
    onStatus: input.onStatus,
    onUploadProgress: input.onUploadProgress,
  });

  if (active) {
    if (sameSource(active, input)) {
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

  if (resumeId && stored.data?.jobId === resumeId && isTerminalStatus(stored.data.status)) {
    return finish(stored.data.job ?? jobFromSnapshot(stored.data));
  }

  if (stored.data && !isPendingJob(stored.data) && !isTerminalStatus(stored.data.status)) {
    const current = await reconcile(stored.data);
    if (!current.ok) {
      return current;
    }
    if (!current.data || isTerminalStatus(current.data.status)) {
      if (resumeId && current.data?.jobId === resumeId) {
        return finish(current.data.job ?? jobFromSnapshot(current.data));
      }
      const pending = persistPending(input);
      if (!pending.ok) {
        return pending;
      }
      return track(input, () => createAndAdvance(input));
    }
    if (sameSource(current.data, input)) {
      const resumed = persist({
        ...current.data,
        fileUri: input.fileUri,
        mimeType: input.mimeType,
        fileName: input.fileName,
        byteSize: input.byteSize,
      });
      if (!resumed.ok) {
        return resumed;
      }
      return track(resumed.data, () => advance(resumed.data));
    }
    const abandoned = await abandon(current.data, "replaced-by-new-file");
    if (!abandoned.ok) {
      return abandoned;
    }
  }

  const pending = persistPending(input);
  if (!pending.ok) {
    return pending;
  }

  return track(input, () => createAndAdvance(input));
}

async function runResume(): Promise<BasaltResult<Job> | null> {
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

  if (isPendingJob(stored.data)) {
    const pending = stored.data;
    return track(pending, () =>
      createAndAdvance({
        fileUri: pending.fileUri,
        mimeType: pending.mimeType,
        fileName: pending.fileName,
        byteSize: pending.byteSize,
      }),
    );
  }

  const current = await reconcile(stored.data);
  if (!current.ok) {
    return current;
  }
  if (!current.data) {
    return null;
  }
  if (isTerminalStatus(current.data.status)) {
    return finish(current.data.job ?? jobFromSnapshot(current.data));
  }

  const snapshot = current.data;
  return track(snapshot, () => advance(snapshot));
}

function track(
  source: { jobId?: string; fileUri: string; fileName?: string; byteSize: number },
  work: () => Promise<BasaltResult<Job>>,
): Promise<BasaltResult<Job>> {
  const promise = work().finally(() => {
    if (active?.promise === promise) {
      active = null;
    }
    setProcessListeners({});
    jobChanged();
  });
  active = {
    jobId: source.jobId ?? PENDING_JOB_ID,
    fileUri: source.fileUri,
    fileName: source.fileName,
    byteSize: source.byteSize,
    promise,
  };
  return promise;
}

async function createAndAdvance(input: ProcessInput): Promise<BasaltResult<Job>> {
  const created = await createJob();
  if (!created.ok) {
    if (!created.error.retryable) {
      clearPersisted();
      jobChanged();
    }
    return created;
  }

  const job: Job = {
    id: created.data.id,
    status: created.data.status,
    createdAt: created.data.createdAt,
  };
  if (active) {
    active.jobId = job.id;
  }

  const stored = savePersisted(snapshotFromInput(input, job));
  if (!stored.ok) {
    return stored;
  }

  debug(job.id, job.status);
  return advance(stored.data);
}

async function advance(snapshot: PersistedJob): Promise<BasaltResult<Job>> {
  for (let step = 0; step < 8; step += 1) {
    const latest = await refresh(snapshot);
    if (!latest.ok) {
      return latest;
    }
    snapshot = latest.data.snapshot;
    const job = { ...latest.data.job, status: snapshot.status };
    debug(job.id, job.status);

    if (isTerminalStatus(job.status)) {
      return finish(job);
    }

    if (isQueuedStatus(job.status)) {
      const ready = await waitFor(snapshot, (status) => {
        return !isQueuedStatus(status);
      });
      if (!ready.ok) {
        return ready;
      }
      snapshot = ready.data.snapshot;
      continue;
    }

    if (job.status === "UPLOAD_READY") {
      const session = await openSession(snapshot);
      if (!session.ok) {
        return session;
      }
      snapshot = session.data;
      continue;
    }

    if (job.status === "UPLOADING") {
      const uploaded = await ensureUploaded(snapshot);
      if (!uploaded.ok) {
        return uploaded;
      }
      snapshot = uploaded.data;
      continue;
    }

    if (isServerOwnedStatus(job.status)) {
      const done = await waitFor(snapshot, isTerminalStatus);
      if (!done.ok) {
        return done;
      }
      return finish(done.data.job);
    }

    return fail(
      error("PROTOCOL", `Unexpected job status '${job.status}'`, false, { jobId: snapshot.jobId }),
    );
  }

  return fail(error("PROTOCOL", "Job did not progress", true, { jobId: snapshot.jobId }));
}

async function refresh(
  snapshot: PersistedJob,
): Promise<BasaltResult<{ snapshot: PersistedJob; job: Job }>> {
  const job = await getJob(snapshot.jobId);
  if (!job.ok) {
    return job;
  }
  const next = persist(mergeJob(snapshot, job.data));
  if (!next.ok) {
    return next;
  }
  return ok({
    snapshot: next.data,
    job: { ...job.data, status: next.data.status },
  });
}

async function waitFor(
  snapshot: PersistedJob,
  done: (status: JobStatus) => boolean,
): Promise<BasaltResult<{ snapshot: PersistedJob; job: Job }>> {
  const job = await pollJob(snapshot.jobId, done, {
    persist: (latest) => {
      snapshot = mergeJob(snapshot, latest);
      persist(snapshot);
    },
  });
  if (!job.ok) {
    return job;
  }
  const next = persist(mergeJob(snapshot, job.data));
  if (!next.ok) {
    return next;
  }
  debug(job.data.id, job.data.status);
  return ok({ snapshot: next.data, job: job.data });
}

async function openSession(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  const session = await createUploadSession(snapshot.jobId, {
    byteSize: snapshot.byteSize,
    mimeType: snapshot.mimeType,
    fileName: snapshot.fileName,
  });
  if (!session.ok) {
    if (session.error.code === "JOB_CONFLICT") {
      return waitForRemoteSession(snapshot);
    }
    return session;
  }

  return persistSession(snapshot, session.data.uploadUrl, session.data.headers);
}

async function ensureUploaded(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  if (snapshot.geminiFileName || snapshot.geminiFileUri) {
    return submitUploaded(snapshot);
  }

  if (!snapshot.upload) {
    const recovered = await recoverUploadHandle(snapshot);
    if (!recovered.ok) {
      return recovered;
    }
    snapshot = recovered.data;
  }

  if (snapshot.geminiFileName || snapshot.geminiFileUri) {
    return submitUploaded(snapshot);
  }

  if (!snapshot.upload) {
    if (isServerOwnedStatus(snapshot.status) || isTerminalStatus(snapshot.status)) {
      return ok(snapshot);
    }
    const abandoned = await abandon(snapshot, "missing-upload-session");
    if (!abandoned.ok) {
      return abandoned;
    }
    return fail(
      error("UPLOAD", "Job is uploading but no Gemini session is stored", false, {
        jobId: snapshot.jobId,
      }),
    );
  }

  const uploaded = await uploadGeminiFile(snapshot);
  if (!uploaded.ok) {
    if (uploaded.error.code === "NOT_FOUND") {
      const abandoned = await abandon(snapshot, "source-file-missing");
      if (!abandoned.ok) {
        return abandoned;
      }
    }
    return uploaded;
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
    return fail(error("UPLOAD", "Gemini file name is missing"));
  }

  const submitted = await submitFile(snapshot.jobId, body);
  if (!submitted.ok) {
    if (submitted.error.code !== "JOB_CONFLICT") {
      return submitted;
    }
    const latest = await refresh(snapshot);
    if (!latest.ok) {
      return latest;
    }
    return ok(latest.data.snapshot);
  }

  const next = persist({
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
  if (!next.ok) {
    return next;
  }
  debug(snapshot.jobId, submitted.data.status);
  return next;
}

function finish(job: Job): BasaltResult<Job> {
  const stored = loadPersisted();
  if (stored.ok && stored.data) {
    persist(mergeJob(stored.data, job));
  }
  debug(job.id, job.status);
  if (job.status === "FAILED") {
    return failedJob(job);
  }
  return ok(job);
}

function persist(snapshot: PersistedJob): BasaltResult<PersistedJob> {
  emitStatus(snapshot.status);
  const saved = savePersisted(snapshot);
  jobChanged();
  return saved;
}

function settleBackground(result: BasaltResult<Job>): BasaltResult<Job> {
  endBackgroundWork(result.ok && result.data.status === "SUCCEEDED");
  return result;
}

function persistPending(input: ProcessInput): BasaltResult<PersistedJob> {
  return persist({
    jobId: PENDING_JOB_ID,
    status: "CREATED",
    createdAt: new Date().toISOString(),
    fileUri: input.fileUri,
    mimeType: input.mimeType,
    fileName: input.fileName,
    byteSize: input.byteSize,
  });
}

async function reconcile(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob | null>> {
  if (isPendingJob(snapshot)) {
    return ok(snapshot);
  }

  const job = await getJob(snapshot.jobId);
  if (!job.ok) {
    if (job.error.code === "JOB_NOT_FOUND" || job.error.code === "HTTP_404") {
      clearPersisted();
      return ok(null);
    }
    return job;
  }
  return persist(mergeJob(snapshot, job.data));
}

async function recoverUploadHandle(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  const latest = await refresh(snapshot);
  if (!latest.ok) {
    return latest;
  }
  snapshot = latest.data.snapshot;

  if (snapshot.upload || snapshot.geminiFileName || snapshot.geminiFileUri) {
    return ok(snapshot);
  }
  if (latest.data.job.status === "UPLOAD_READY") {
    return openSession(snapshot);
  }
  if (isServerOwnedStatus(snapshot.status) || isTerminalStatus(snapshot.status)) {
    return ok(snapshot);
  }
  return waitForRemoteSession(snapshot);
}

async function waitForRemoteSession(snapshot: PersistedJob): Promise<BasaltResult<PersistedJob>> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const latest = await refresh(snapshot);
    if (!latest.ok) {
      return latest;
    }
    snapshot = latest.data.snapshot;
    const job = latest.data.job;

    if (job.file?.name || job.file?.uri) {
      return persist(
        mergeJob(
          {
            ...snapshot,
            geminiFileName: asName(job.file?.name) ?? snapshot.geminiFileName,
            geminiFileUri: asUri(job.file?.uri) ?? snapshot.geminiFileUri,
          },
          job,
        ),
      );
    }

    if (snapshot.upload) {
      return ok(snapshot);
    }

    if (job.upload?.uploadUrl) {
      return persistSession(snapshot, job.upload.uploadUrl, sessionHeaders());
    }

    if (isServerOwnedStatus(job.status) || isTerminalStatus(job.status)) {
      return ok(snapshot);
    }

    if (attempt < 4) {
      await delay(400 * 2 ** attempt);
    }
  }

  return ok(snapshot);
}

async function abandon(snapshot: PersistedJob, reason: string): Promise<BasaltResult<PersistedJob>> {
  if (snapshot.geminiFileName || snapshot.geminiFileUri) {
    const submitted = await submitUploaded(snapshot);
    if (submitted.ok) {
      snapshot = submitted.data;
    }
  }

  const cancelled = await cancelJob(snapshot.jobId, reason);
  const latest = await getJob(snapshot.jobId);
  if (latest.ok) {
    return persist(
      mergeJob(snapshot, {
        ...latest.data,
        status: isTerminalStatus(latest.data.status) ? latest.data.status : "FAILED",
        error: latest.data.error ?? {
          code: "CANCELLED",
          message: reason,
          retryable: false,
        },
      }),
    );
  }

  if (!cancelled.ok && cancelled.error.code !== "JOB_CONFLICT") {
    return persist({
      ...snapshot,
      status: "FAILED",
      job: {
        id: snapshot.jobId,
        status: "FAILED",
        createdAt: snapshot.createdAt,
        error: cancelled.error,
      },
    });
  }

  return persist({
    ...snapshot,
    status: "FAILED",
    job: {
      id: snapshot.jobId,
      status: "FAILED",
      createdAt: snapshot.createdAt,
      error: {
        code: "CANCELLED",
        message: reason,
        retryable: false,
      },
    },
  });
}

function persistSession(
  snapshot: PersistedJob,
  uploadUrl: string,
  headers: Record<string, string>,
): BasaltResult<PersistedJob> {
  if (!uploadUrl) {
    return fail(error("UPLOAD", "Gemini upload URL is missing"));
  }

  const next = persist({
    ...snapshot,
    status: snapshot.status === "UPLOAD_READY" ? "UPLOADING" : snapshot.status,
    upload: snapshot.upload ?? {
      url: uploadUrl,
      offset: Number(headers["X-Goog-Upload-Offset"] ?? 0) || 0,
      inFlight: false,
      headers: { ...headers },
    },
  });
  if (!next.ok) {
    return next;
  }
  debug(snapshot.jobId, next.data.status);
  return next;
}

function sessionHeaders(): Record<string, string> {
  return {
    "X-Goog-Upload-Command": "upload, finalize",
    "X-Goog-Upload-Offset": "0",
  };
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
    mimeType: preferredMimeType(input.mimeType, input.fileName),
    fileName: input.fileName,
    byteSize: input.byteSize,
    onStatus: typeof input.onStatus === "function" ? input.onStatus : undefined,
    onUploadProgress:
      typeof input.onUploadProgress === "function" ? input.onUploadProgress : undefined,
  });
}

function jobFromSnapshot(snapshot: PersistedJob): Job {
  return (
    snapshot.job ?? {
      id: snapshot.jobId,
      status: snapshot.status,
      createdAt: snapshot.createdAt,
      updatedAt: snapshot.updatedAt,
    }
  );
}

function asName(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("files/") ? value : undefined;
}

function asUri(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

let lastDebug: { jobId: string; status: string } | null = null;

function debug(jobId: string, status: string) {
  emitStatus(status);
  if (lastDebug?.jobId === jobId && lastDebug.status === status) {
    return;
  }
  lastDebug = { jobId, status };
  if (__DEV__) {
    console.log(`[basalt-api] ${jobId} ${status}`);
  }
}
