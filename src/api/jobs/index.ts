import { registerBackgroundWork } from "./background";
import { resumeAll, startJob as enqueue } from "./engine";
import { hydrate, getJob as readJob, listJobs as readJobs, subscribe as listen } from "./store";
import type { Job, JobResult, StartJobInput } from "./types";

export { subscribe } from "./store";
export { startJob } from "./engine";
export type {
  Job,
  JobError,
  JobErrorCode,
  JobProgress,
  JobResult,
  JobResultPayload,
  JobStatus,
  StartJobInput,
  Unsubscribe,
} from "./types";

let bootstrapped = false;

/** Load persisted jobs, register background work, and resume in-flight pipelines. */
export function bootstrap(): void {
  if (bootstrapped) {
    return;
  }
  bootstrapped = true;
  void (async () => {
    await hydrate();
    await registerBackgroundWork();
    await resumeAll();
  })();
}

export async function getJob(id: string): Promise<Job | null> {
  await hydrate();
  return readJob(id);
}

export async function listJobs(): Promise<Job[]> {
  await hydrate();
  return readJobs();
}

export type JobsApi = {
  startJob: (input: StartJobInput) => Promise<JobResult<Job>>;
  getJob: (id: string) => Promise<Job | null>;
  listJobs: () => Promise<Job[]>;
  subscribe: typeof listen;
};

export const jobs: JobsApi = {
  startJob: enqueue,
  getJob,
  listJobs,
  subscribe: listen,
};

bootstrap();
