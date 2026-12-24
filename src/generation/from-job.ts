import type { BasaltError, PersistedJob } from "@/api/basalt-api/types";

import type { GenerationProblem, GenerationStep } from "./types";

type JobSnapshot = Pick<PersistedJob, "status" | "byteSize" | "upload">;

function uploaded({ byteSize, upload }: JobSnapshot) {
  if (byteSize <= 0) return 0;
  return Math.min(1, Math.max(0, (upload?.offset ?? 0) / byteSize));
}

/** What a job of the Basalt API is doing, or null once it is over. */
export function stepFromJob(
  job: JobSnapshot,
  online = true,
): GenerationStep | null {
  switch (job.status) {
    case "CREATED":
    case "QUEUED":
    case "ADMITTED":
    case "UPLOAD_READY":
      return { step: "queued" };
    case "UPLOADING":
      return { step: online ? "uploading" : "offline", progress: uploaded(job) };
    case "SUCCEEDED":
    case "FAILED":
      return null;
    default:
      return { step: "generating" };
  }
}

const problems: Record<string, GenerationProblem> = {
  NETWORK: "offline",
  QUOTA_EXHAUSTED: "busy",
  CAPACITY: "busy",
  MODEL_UNAVAILABLE: "busy",
  HTTP_429: "busy",
  HTTP_503: "busy",
  AUTH_UNAVAILABLE: "busy",
  DAILY_LIMIT: "limit",
  FILE_INVALID: "file",
  FILE_FAILED: "file",
  UNSUPPORTED_MEDIA: "file",
  HTTP_413: "file",
  NO_SPEECH: "noSpeech",
};

/** What to tell about an error of the Basalt API. */
export function problemFromError({
  code,
}: Pick<BasaltError, "code">): GenerationProblem {
  return problems[code] ?? "general";
}
