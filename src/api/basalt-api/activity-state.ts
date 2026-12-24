import type { JobStatus, PersistedJob } from "./types";

/** What the Live Activity of a job shows. */
export type JobActivityState =
  | { step: "queue" }
  | { step: "upload"; progress: number }
  | { step: "generate"; progress: number }
  | { step: "offline" }
  | { step: "done"; name?: string }
  | { step: "failed" };

type JobSnapshot = Pick<PersistedJob, "status" | "byteSize" | "upload" | "title">;

/** The server only says which stage it is in, so each stands for a share. */
const GENERATE_PROGRESS: Partial<Record<JobStatus, number>> = {
  FILE_VERIFYING: 0.5,
  FILE_PROCESSING: 0.62,
  RUNNING_PRIMARY: 0.75,
  RUNNING_FALLBACK: 0.88,
  CLEANUP: 0.94,
  CLEANUP_RETRYING: 0.97,
};

export function activityState(
  { status, byteSize, upload, title }: JobSnapshot,
  online: boolean,
): JobActivityState {
  if (status === "SUCCEEDED") {
    return { step: "done", name: title };
  }
  if (status === "FAILED") {
    return { step: "failed" };
  }
  if (!online) {
    return { step: "offline" };
  }
  if (status === "UPLOADING") {
    const share = byteSize > 0 ? (upload?.offset ?? 0) / byteSize : 0;
    return { step: "upload", progress: Math.min(1, Math.max(0, share)) };
  }
  const progress = GENERATE_PROGRESS[status];
  return progress === undefined
    ? { step: "queue" }
    : { step: "generate", progress };
}
