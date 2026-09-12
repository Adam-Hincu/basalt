import { Directory, File, Paths } from "expo-file-system";

import { fromUnknown } from "./error";
import type { Job, StoredJob, Unsubscribe } from "./types";

type AllListener = (jobs: Job[]) => void;
type OneListener = (job: Job | null) => void;

const memory = new Map<string, StoredJob>();
const allListeners = new Set<AllListener>();
const oneListeners = new Map<string, Set<OneListener>>();

let chain: Promise<unknown> = Promise.resolve();
let hydrated = false;

export function exclusive<T>(work: () => Promise<T>): Promise<T> {
  const next = chain.then(work, work);
  chain = next.then(
    () => undefined,
    () => undefined,
  );
  return next;
}

export async function hydrate(): Promise<void> {
  await exclusive(async () => {
    if (hydrated) {
      return;
    }
    memory.clear();
    for (const job of readAllFromDisk()) {
      memory.set(job.clientRequestId, job);
    }
    hydrated = true;
    emit();
  });
}

export async function insert(job: StoredJob): Promise<StoredJob> {
  return exclusive(async () => {
    memory.set(job.clientRequestId, job);
    writeDisk(job);
    emit(job);
    return job;
  });
}

export async function patch(
  id: string,
  updater: (job: StoredJob) => StoredJob,
): Promise<StoredJob | null> {
  return exclusive(async () => {
    const current = lookup(id);
    if (!current) {
      return null;
    }
    const next = { ...updater(current), updatedAt: Date.now() };
    memory.set(next.clientRequestId, next);
    writeDisk(next);
    emit(next);
    return next;
  });
}

export function getStored(id: string): StoredJob | null {
  return lookup(id);
}

export function getJob(id: string): Job | null {
  const job = lookup(id);
  return job ? toPublic(job) : null;
}

export function listJobs(): Job[] {
  return [...memory.values()]
    .map(toPublic)
    .sort((left, right) => right.updatedAt - left.updatedAt);
}

export function listStored(): StoredJob[] {
  return [...memory.values()].sort((left, right) => right.updatedAt - left.updatedAt);
}

export function subscribe(listener: AllListener): Unsubscribe;
export function subscribe(jobId: string, listener: OneListener): Unsubscribe;
export function subscribe(
  jobIdOrListener: string | AllListener,
  maybeListener?: OneListener,
): Unsubscribe {
  if (typeof jobIdOrListener === "function") {
    allListeners.add(jobIdOrListener);
    jobIdOrListener(listJobs());
    return () => {
      allListeners.delete(jobIdOrListener);
    };
  }

  const listener = maybeListener;
  if (!listener) {
    return () => undefined;
  }
  const bucket = oneListeners.get(jobIdOrListener) ?? new Set();
  bucket.add(listener);
  oneListeners.set(jobIdOrListener, bucket);
  listener(getJob(jobIdOrListener));
  return () => {
    const current = oneListeners.get(jobIdOrListener);
    current?.delete(listener);
    if (current && current.size === 0) {
      oneListeners.delete(jobIdOrListener);
    }
  };
}

export function toPublic(job: StoredJob): Job {
  return {
    clientRequestId: job.clientRequestId,
    jobId: job.jobId,
    status: job.status,
    mimeType: job.mimeType,
    byteSize: job.byteSize,
    displayName: job.displayName,
    instruction: job.instruction,
    fileUri: job.fileUri,
    fileId: job.fileId,
    result: job.result,
    error: job.error,
    progress: job.progress,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

function lookup(id: string): StoredJob | null {
  const direct = memory.get(id);
  if (direct) {
    return direct;
  }
  for (const job of memory.values()) {
    if (job.jobId === id) {
      return job;
    }
  }
  return null;
}

function emit(job?: StoredJob): void {
  const jobs = listJobs();
  for (const listener of allListeners) {
    listener(jobs);
  }
  if (!job) {
    for (const [key, listeners] of oneListeners) {
      const current = getJob(key);
      for (const listener of listeners) {
        listener(current);
      }
    }
    return;
  }
  const publicJob = toPublic(job);
  notifyOne(job.clientRequestId, publicJob);
  if (job.jobId) {
    notifyOne(job.jobId, publicJob);
  }
}

function notifyOne(key: string, job: Job): void {
  const listeners = oneListeners.get(key);
  if (!listeners) {
    return;
  }
  for (const listener of listeners) {
    listener(job);
  }
}

function jobsDirectory(): Directory {
  return new Directory(
    Paths.document.parentDirectory,
    "Library",
    "Application Support",
    "basalt",
    "jobs",
  );
}

function ensureDirectory(): Directory {
  const directory = jobsDirectory();
  if (!directory.exists) {
    directory.create({ intermediates: true, idempotent: true });
  }
  return directory;
}

function writeDisk(job: StoredJob): void {
  const directory = ensureDirectory();
  const dest = new File(directory, `${job.clientRequestId}.json`);
  const tmp = new File(directory, `${job.clientRequestId}.json.tmp`);
  try {
    if (tmp.exists) {
      tmp.delete();
    }
    tmp.create();
    tmp.write(JSON.stringify(job));
    if (dest.exists) {
      dest.delete();
    }
    tmp.moveSync(dest, { overwrite: true });
  } catch (cause) {
    throw fromUnknown(cause, "io");
  }
}

function readAllFromDisk(): StoredJob[] {
  try {
    const directory = jobsDirectory();
    if (!directory.exists) {
      return [];
    }
    const jobs: StoredJob[] = [];
    for (const item of directory.list()) {
      if (!(item instanceof File) || !item.name.endsWith(".json") || item.name.endsWith(".tmp")) {
        continue;
      }
      const parsed = parseStored(item.textSync());
      if (parsed) {
        jobs.push(parsed);
      }
    }
    return jobs;
  } catch {
    return [];
  }
}

function parseStored(raw: string): StoredJob | null {
  try {
    const value = JSON.parse(raw) as StoredJob;
    if (
      typeof value.clientRequestId !== "string" ||
      typeof value.status !== "string" ||
      typeof value.fileUri !== "string"
    ) {
      return null;
    }
    return value;
  } catch {
    return null;
  }
}
