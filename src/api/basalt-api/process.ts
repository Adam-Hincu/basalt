import { File } from "expo-file-system";

import { isCancelled, setCancelled } from "./cancel-state";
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
import { jobChanged } from "./notify";
import { clearPersisted, loadPersisted, mergeJob, savePersisted, sameSource, snapshotFromInput } from "./persist";
import type { BasaltResult, Job, JobStatus, PersistedJob, ProcessInput } from "./types";
import { isServerOwnedStatus, isTerminalStatus } from "./types";
import { uploadGeminiFile } from "./upload";

type ActiveWork = {
  jobId: string;
  fileUri: string;
  promise: Promise<BasaltResult<Job>>;
};

let active: ActiveWork | null = null;
let queue: Promise<unknown> = Promise.resolve();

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

export function cancel(reason = "user-stop"): Promise<BasaltResult<null>> {
  setCancelled(true);
  return runCancel(reason);
}

export { isCancelled };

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

async function runCancel(reason: string): Promise<BasaltResult<null>> {
  const jobId = active?.jobId;
  const stored = loadPersisted();
  const id =
    jobId && jobId !== "pending"
      ? jobId
      : stored.ok && stored.data
        ? stored.data.jobId
        : undefined;

  if (id) {
    await cancelJob(id, reason);
  }

  const cleared = clearPersisted();
  jobChanged();
  return cleared.ok ? ok(null) : cleared;
}

async function runProcess(input: ProcessInput): Promise<BasaltResult<Job>> {
  setCancelled(false);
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
    return track(stored.data, () => advance(stored.data as PersistedJob));
  }

  return track(checked.data, () => createAndAdvance(checked.data));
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

async function createAndAdvance(input: ProcessInput): Promise<BasaltResult<Job>> {
  const created = await createJob();
  if (!created.ok) {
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
    const stopped = stoppedResult();
    if (stopped) {
      return stopped;
    }

    const latest = await refresh(snapshot);
    if (!latest.ok) {
      return latest;
    }
    snapshot = latest.data.snapshot;
    const job = latest.data.job;
    debug(job.id, job.status);

    if (isTerminalStatus(job.status)) {
      return finish(job);
    }

    if (job.status === "CREATED" || job.status === "QUEUED" || job.status === "ADMITTED") {
      const ready = await waitFor(snapshot, (status) => {
        return status === "UPLOAD_READY" || isTerminalStatus(status);
      });
      if (!ready.ok) {
        return ready;
      }
      const readyStopped = stoppedResult();
      if (readyStopped) {
        return readyStopped;
      }
      snapshot = ready.data.snapshot;
      continue;
    }

    if (job.status === "UPLOAD_READY") {
      const session = await openSession(snapshot);
      if (!session.ok) {
        return session;
      }
      const sessionStopped = stoppedResult();
      if (sessionStopped) {
        return sessionStopped;
      }
      snapshot = session.data;
      continue;
    }

    if (job.status === "UPLOADING") {
      const uploaded = await ensureUploaded(snapshot);
      if (!uploaded.ok) {
        return uploaded;
      }
      const uploadStopped = stoppedResult();
      if (uploadStopped) {
        return uploadStopped;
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
  return ok({ snapshot: next.data, job: job.data });
}

async function waitFor(
  snapshot: PersistedJob,
  done: (status: JobStatus) => boolean,
): Promise<BasaltResult<{ snapshot: PersistedJob; job: Job }>> {
  const job = await pollJob(snapshot.jobId, done, {
    persist: (latest) => {
      if (isCancelled()) {
        return;
      }
      snapshot = mergeJob(snapshot, latest);
      persist(snapshot);
    },
    isCancelled,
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
      const latest = await refresh(snapshot);
      if (!latest.ok) {
        return latest;
      }
      return ok(latest.data.snapshot);
    }
    return session;
  }

  const next = persist({
    ...snapshot,
    status: "UPLOADING",
    upload: {
      url: session.data.uploadUrl,
      offset: Number(session.data.headers["X-Goog-Upload-Offset"] ?? 0) || 0,
      inFlight: false,
      headers: { ...session.data.headers },
    },
  });
  if (!next.ok) {
    return next;
  }
  debug(snapshot.jobId, "UPLOADING");
  return next;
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
    if (latest.data.job.status === "UPLOAD_READY") {
      const session = await openSession(latest.data.snapshot);
      if (!session.ok) {
        return session;
      }
      snapshot = session.data;
    } else if (latest.data.job.file?.name || latest.data.job.file?.uri) {
      return persist(
        mergeJob(
          {
            ...latest.data.snapshot,
            geminiFileName: asName(latest.data.job.file?.name),
            geminiFileUri: asUri(latest.data.job.file?.uri),
          },
          latest.data.job,
        ),
      );
    } else if (isServerOwnedStatus(latest.data.job.status) || isTerminalStatus(latest.data.job.status)) {
      return ok(latest.data.snapshot);
    } else {
      await cancelJob(snapshot.jobId, "missing-upload-session");
      return fail(
        error("UPLOAD", "Job is uploading but no Gemini session is stored", false, {
          jobId: snapshot.jobId,
        }),
      );
    }
  }

  const uploaded = await uploadGeminiFile(snapshot);
  if (!uploaded.ok) {
    if (uploaded.error.code === "NOT_FOUND") {
      await cancelJob(snapshot.jobId, "source-file-missing");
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
  if (isCancelled()) {
    return ok(snapshot);
  }
  const saved = savePersisted(snapshot);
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
  });
}

function asName(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("files/") ? value : undefined;
}

function asUri(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function stoppedResult(): BasaltResult<never> | null {
  if (!isCancelled()) {
    return null;
  }
  return fail(error("CANCELLED", "Job was cancelled", false));
}

function debug(jobId: string, status: string) {
  if (__DEV__) {
    console.log(`[basalt-api] ${jobId} ${status}`);
  }
}
