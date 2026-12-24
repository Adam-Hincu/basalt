import { Directory, File, Paths } from "expo-file-system";

import { error, fail, ok } from "./error";
import type { BasaltResult, Job, JobStatus, PersistedJob, ProcessInput } from "./types";
import { isJobStatus, preferJobStatus } from "./types";

const STORE_NAME = "job.json";

export function loadPersisted(): BasaltResult<PersistedJob | null> {
  try {
    const file = storeFile();
    if (!file.exists) {
      return ok(null);
    }
    const parsed: unknown = JSON.parse(file.textSync());
    const snapshot = asPersisted(parsed);
    if (!snapshot) {
      return fail(error("PERSIST", "Stored job snapshot is invalid"));
    }
    return ok(snapshot);
  } catch (cause) {
    return fail(error("PERSIST", "Could not read the stored job", true, { cause: String(cause) }));
  }
}

export function savePersisted(snapshot: PersistedJob): BasaltResult<PersistedJob> {
  try {
    const file = storeFile();
    const directory = file.parentDirectory;
    if (!directory.exists) {
      directory.create({ intermediates: true, idempotent: true });
    }
    if (!file.exists) {
      file.create({ intermediates: true, overwrite: true });
    }
    file.writeSync(JSON.stringify(snapshot));
    return ok(snapshot);
  } catch (cause) {
    return fail(error("PERSIST", "Could not store the job", true, { cause: String(cause) }));
  }
}

export function clearPersisted(): BasaltResult<null> {
  try {
    const file = storeFile();
    if (file.exists) {
      file.delete();
    }
    return ok(null);
  } catch (cause) {
    return fail(error("PERSIST", "Could not clear the stored job", true, { cause: String(cause) }));
  }
}

export function mergeJob(snapshot: PersistedJob, job: Job): PersistedJob {
  const gemini = job.file;
  const remoteUrl = asUri(job.upload?.uploadUrl);
  const existing = snapshot.upload;
  const upload =
    existing ??
    (remoteUrl
      ? {
          url: remoteUrl,
          offset: 0,
          inFlight: false,
          headers: {
            "X-Goog-Upload-Command": "upload, finalize",
            "X-Goog-Upload-Offset": "0",
          },
        }
      : undefined);

  const status = preferJobStatus(snapshot.status, job.status);

  return {
    ...snapshot,
    jobId: job.id,
    status,
    createdAt: job.createdAt || snapshot.createdAt,
    updatedAt: job.updatedAt,
    geminiFileName: asFileName(gemini?.name) ?? snapshot.geminiFileName,
    geminiFileUri: asUri(gemini?.uri) ?? snapshot.geminiFileUri,
    upload,
    job: job.status === status ? job : { ...job, status },
  };
}

export function snapshotFromInput(
  input: ProcessInput,
  job: Job,
  extras: Partial<PersistedJob> = {},
): PersistedJob {
  return mergeJob(
    {
      jobId: job.id,
      status: job.status,
      createdAt: job.createdAt,
      fileUri: input.fileUri,
      mimeType: input.mimeType,
      fileName: input.fileName,
      title: input.title,
      byteSize: input.byteSize,
      ...extras,
    },
    job,
  );
}

export function sameSource(snapshot: PersistedJob, input: ProcessInput): boolean {
  return (
    baseName(snapshot.fileUri) === baseName(input.fileUri) &&
    snapshot.byteSize === input.byteSize
  );
}

function baseName(uri: string): string | undefined {
  return uri.split("/").at(-1);
}

export function touchStatus(snapshot: PersistedJob, status: JobStatus): PersistedJob {
  return { ...snapshot, status };
}

function storeFile(): File {
  return new File(storeDirectory(), STORE_NAME);
}

function storeDirectory(): Directory {
  return new Directory(
    Paths.document.parentDirectory,
    "Library",
    "Application Support",
    "basalt-api",
  );
}

function asPersisted(value: unknown): PersistedJob | null {
  if (typeof value !== "object" || value === null) {
    return null;
  }
  const next = value as Partial<PersistedJob>;
  if (
    typeof next.jobId !== "string" ||
    !isJobStatus(next.status) ||
    typeof next.createdAt !== "string" ||
    typeof next.fileUri !== "string" ||
    typeof next.mimeType !== "string" ||
    typeof next.byteSize !== "number" ||
    !Number.isFinite(next.byteSize)
  ) {
    return null;
  }

  const upload = asUpload(next.upload);

  return {
    jobId: next.jobId,
    status: next.status,
    createdAt: next.createdAt,
    updatedAt: typeof next.updatedAt === "string" ? next.updatedAt : undefined,
    fileUri: next.fileUri,
    mimeType: next.mimeType,
    fileName: typeof next.fileName === "string" ? next.fileName : undefined,
    title: typeof next.title === "string" ? next.title : undefined,
    byteSize: next.byteSize,
    geminiFileName: asFileName(next.geminiFileName),
    geminiFileUri: asUri(next.geminiFileUri),
    upload: upload ?? undefined,
    job: next.job,
  };
}

function asUpload(value: PersistedJob["upload"]): PersistedJob["upload"] | null {
  if (value == null) {
    return null;
  }
  if (
    typeof value.url !== "string" ||
    typeof value.offset !== "number" ||
    !Number.isFinite(value.offset) ||
    typeof value.inFlight !== "boolean" ||
    typeof value.headers !== "object" ||
    value.headers === null
  ) {
    return null;
  }
  return {
    url: value.url,
    offset: Math.max(0, Math.floor(value.offset)),
    inFlight: value.inFlight,
    headers: { ...value.headers },
  };
}

function asFileName(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("files/") ? value : undefined;
}

function asUri(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}
