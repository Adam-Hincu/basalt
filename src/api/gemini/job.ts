import { File } from "expo-file-system";

import { ensureDirectory, readJson, writeJson } from "@/api/files";

import type { GenerateWithMediaResult } from "./types";

const JOB_DIR = "generation";
const JOB_NAME = "job.json";
const VERSION = 1;

const LOCATION = {
  root: "document" as const,
  path: JOB_DIR,
  name: JOB_NAME,
};

export type GenerationPhase =
  | "session"
  | "uploading"
  | "uploaded"
  | "generating"
  | "done"
  | "failed";

export type GenerationJob = {
  version: typeof VERSION;
  id: string;
  phase: GenerationPhase;
  createdAt: number;
  updatedAt: number;
  localUri: string;
  mimeType: string;
  sizeBytes: number;
  displayName: string;
  /** Recording note id whose sidecar receives title/markdown. */
  noteId?: string;
  /** Set when the user explicitly tapped Summarize. */
  userInitiated?: boolean;
  prompt?: string;
  uploadUrl?: string;
  ticket?: string;
  ticketExpiresAt?: number;
  geminiFileName?: string;
  geminiFileUri?: string;
  bytesSent?: number;
  result?: GenerateWithMediaResult;
  /** True once title/markdown have been written to the note sidecar. */
  appliedToNote?: boolean;
  error?: { code: string; message: string };
};

export function createJobId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function newJob(
  input: Pick<
    GenerationJob,
    | "localUri"
    | "mimeType"
    | "sizeBytes"
    | "displayName"
    | "prompt"
    | "noteId"
  >,
): GenerationJob {
  const now = Date.now();
  return {
    version: VERSION,
    id: createJobId(),
    phase: "session",
    createdAt: now,
    updatedAt: now,
    ...input,
  };
}

export function loadJob(): GenerationJob | null {
  const job = readJson<GenerationJob | null>(LOCATION, null);
  if (!job || job.version !== VERSION || typeof job.id !== "string") {
    return null;
  }
  if (typeof job.localUri !== "string" || typeof job.mimeType !== "string") {
    return null;
  }
  return job;
}

export function saveJob(job: GenerationJob): GenerationJob {
  const next = { ...job, updatedAt: Date.now() };
  try {
    writeJson(LOCATION, next);
  } catch {
    // Persistence must never fail the live transfer. Resume may be unavailable.
  }
  return next;
}

export function patchJob(
  job: GenerationJob,
  patch: Partial<Omit<GenerationJob, "id" | "version" | "createdAt">>,
): GenerationJob {
  return saveJob({ ...job, ...patch });
}

export function clearJob(): void {
  try {
    const file = new File(ensureDirectory(JOB_DIR), JOB_NAME);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // ignore
  }
}

export function sameMedia(job: GenerationJob, uri: string): boolean {
  return job.localUri === uri;
}

export function isOpenJob(job: GenerationJob | null): boolean {
  return job != null && job.phase !== "done" && job.phase !== "failed";
}
