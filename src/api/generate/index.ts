import { AppState } from "react-native";
import { useSyncExternalStore } from "react";

import { process, stop, type BasaltError, type BasaltResult, type Job } from "@/api/basalt-api";
import { concludeActivity, setActivityNoteTitle } from "@/api/basalt-api/activity";
import { onJobChange } from "@/api/basalt-api/notify";
import { clearPersisted, loadPersisted } from "@/api/basalt-api/persist";
import { resumePersisted } from "@/api/basalt-api/process";
import type { JobStatus, PersistedJob } from "@/api/basalt-api/types";
import { isTerminalStatus } from "@/api/basalt-api/types";
import { notes } from "@/api/notes";
import { notifySuccess, notifyError } from "@/haptics";

/**
 * Connects notes to the Basalt job pipeline.
 *
 * The job snapshot persisted by `basalt-api` is the single source of truth: it
 * survives the app being closed, and its `fileUri` points into the note's own
 * folder, so the note it belongs to can always be recovered. Every job change
 * runs `reconcile()`, which copies the outcome into the note store.
 */

export type GenerationPhase = "starting" | "queue" | "upload" | "process";

export type GenerationProgress = {
  noteId: string;
  phase: GenerationPhase;
  /** 0…1 across the whole pipeline. */
  fraction: number;
  /** 0…1 of the upload, while uploading. */
  upload: number;
};

const RETRY_DELAY_MS = 5_000;

let started = false;
let pendingNoteId: string | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let progress: GenerationProgress | null = null;
const progressListeners = new Set<() => void>();

export function noteIdFromUri(uri: string | undefined): string | null {
  const match = uri?.match(/\/notes\/([A-Za-z0-9-]+)\/[^/]+$/);
  return match ? match[1] : null;
}

function storedJob(): PersistedJob | null {
  const stored = loadPersisted();
  return stored.ok ? stored.data : null;
}

/** The note whose job is in flight, if any. Only one job runs at a time. */
export function busyNoteId(): string | null {
  if (pendingNoteId) return pendingNoteId;
  const job = storedJob();
  return job && !isTerminalStatus(job.status) ? noteIdFromUri(job.fileUri) : null;
}

export type GenerateOutcome = { ok: true } | { ok: false; error: BasaltError };

export async function generate(noteId: string): Promise<GenerateOutcome> {
  start();
  const note = notes.get(noteId);
  if (!note || note.trashedAt) {
    return { ok: false, error: { code: "NOT_FOUND", message: "Note not found", retryable: false } };
  }
  const busy = busyNoteId();
  if (busy && busy !== noteId) {
    return { ok: false, error: { code: "BUSY", message: "Another note is generating", retryable: false } };
  }

  notes.setGeneration(noteId, { state: "running", startedAt: new Date().toISOString() });
  setActivityNoteTitle(note.title);
  pendingNoteId = noteId;
  publishProgress();
  let result: BasaltResult<Job>;
  try {
    result = await process({
      fileUri: notes.audioUri(note),
      mimeType: note.mimeType,
      fileName: note.audioFile,
      byteSize: note.byteSize,
    });
  } finally {
    pendingNoteId = null;
  }
  settle(noteId, result);
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}

/** Stops the job for this note and returns the draft to idle. */
export async function cancel(noteId: string): Promise<void> {
  if (busyNoteId() === noteId) {
    await stop("user-stop");
  }
  notes.setGeneration(noteId, undefined);
  publishProgress();
}

/** Called once at launch. */
export function start() {
  if (started) return;
  started = true;
  onJobChange(() => {
    reconcile();
    publishProgress();
  });
  AppState.addEventListener("change", (next) => {
    if (next === "active") {
      reconcile();
      scheduleRetry(0);
    }
  });
  reconcile();
  sweepOrphans();
  notes.purgeExpired();
}

function settle(noteId: string, result: BasaltResult<Job>) {
  reconcile();
  if (result.ok) return;
  const job = storedJob();
  const owned = job && noteIdFromUri(job.fileUri) === noteId;
  if (owned && !isTerminalStatus(job.status)) {
    // Interrupted mid-flight (offline, timeout). The job lives on; try again shortly.
    if (result.error.retryable || result.error.code === "NETWORK" || result.error.code === "TIMEOUT") {
      scheduleRetry(RETRY_DELAY_MS);
      return;
    }
    // A refusal that retrying won't fix (the server already ended the job, or
    // rejected it). Drop the local job so the note doesn't hang mid-pipeline.
    void stop("client-error");
    fail(noteId, result.error);
    return;
  }
  if (result.error.code === "CANCELLED") {
    notes.setGeneration(noteId, undefined);
    return;
  }
  if (!owned || isTerminalStatus(job.status)) {
    const note = notes.get(noteId);
    if (note?.generation?.state === "running") {
      fail(noteId, result.error);
    }
  }
}

function reconcile() {
  const job = storedJob();
  if (!job) {
    resetStaleRunning(null);
    return;
  }
  const noteId = noteIdFromUri(job.fileUri);
  const note = noteId ? notes.get(noteId) : undefined;

  if (!noteId || !note) {
    // Job for something that no longer exists (deleted note, dev tools upload).
    if (isTerminalStatus(job.status)) clearPersisted();
    else if (noteId) void stop("note-deleted");
    resetStaleRunning(null);
    return;
  }

  if (note.trashedAt && !isTerminalStatus(job.status)) {
    void stop("note-deleted");
    return;
  }

  if (job.status === "SUCCEEDED") {
    const text = job.job?.result?.text;
    if (text) {
      notes.applyResult(noteId, { text, model: job.job?.result?.model });
      concludeActivity("done", notes.get(noteId)?.title);
      notifySuccess();
    } else {
      fail(noteId, { code: "EMPTY_RESULT", message: "The server returned no notes" });
      concludeActivity("failed");
    }
    clearPersisted();
    resetStaleRunning(null);
    return;
  }

  if (job.status === "FAILED") {
    const error = job.job?.error;
    if (error?.code === "CANCELLED") {
      notes.setGeneration(noteId, undefined);
    } else {
      fail(noteId, error ?? { code: "JOB_FAILED", message: "" });
      concludeActivity("failed");
    }
    clearPersisted();
    resetStaleRunning(null);
    return;
  }

  if (note.generation?.state !== "running") {
    notes.setGeneration(noteId, { state: "running", startedAt: job.createdAt });
  }
  setActivityNoteTitle(note.title);
  resetStaleRunning(noteId);
}

/** A draft marked as generating with no job behind it was interrupted before the job existed. */
function resetStaleRunning(activeId: string | null) {
  for (const note of notes.getSnapshot()) {
    if (
      note.generation?.state === "running" &&
      note.id !== activeId &&
      note.id !== pendingNoteId
    ) {
      notes.setGeneration(note.id, undefined);
    }
  }
}

function fail(noteId: string, error: Pick<BasaltError, "code" | "message">) {
  notes.setGeneration(noteId, {
    state: "failed",
    code: error.code,
    message: error.message,
    failedAt: new Date().toISOString(),
  });
  notifyError();
}

function scheduleRetry(delay: number) {
  if (retryTimer) clearTimeout(retryTimer);
  retryTimer = setTimeout(() => {
    retryTimer = null;
    if (AppState.currentState !== "active") return;
    const job = storedJob();
    if (!job || isTerminalStatus(job.status)) return;
    const noteId = noteIdFromUri(job.fileUri);
    void resumePersisted().then((result) => {
      if (result && noteId) settle(noteId, result);
    });
  }, delay);
}

/** Removes leftover recordings and upload slices from interrupted sessions. */
function sweepOrphans() {
  // Notes whose folder lost its audio cannot be played or generated: keep the
  // text, but nothing to clean here. Temporary recording files are swept by
  // the recorder on launch.
}

const PHASE: Record<JobStatus, GenerationPhase> = {
  CREATED: "queue",
  QUEUED: "queue",
  ADMITTED: "queue",
  UPLOAD_READY: "queue",
  UPLOADING: "upload",
  FILE_VERIFYING: "process",
  FILE_PROCESSING: "process",
  RUNNING_PRIMARY: "process",
  RUNNING_FALLBACK: "process",
  CLEANUP: "process",
  CLEANUP_RETRYING: "process",
  SUCCEEDED: "process",
  FAILED: "process",
};

const PROCESS_FRACTION: Partial<Record<JobStatus, number>> = {
  FILE_VERIFYING: 0.55,
  FILE_PROCESSING: 0.62,
  RUNNING_PRIMARY: 0.72,
  RUNNING_FALLBACK: 0.85,
  CLEANUP: 0.95,
  CLEANUP_RETRYING: 0.97,
};

function computeProgress(): GenerationProgress | null {
  const job = storedJob();
  if (!job || isTerminalStatus(job.status)) {
    return pendingNoteId
      ? { noteId: pendingNoteId, phase: "starting", fraction: 0.02, upload: 0 }
      : null;
  }
  const noteId = noteIdFromUri(job.fileUri);
  if (!noteId) return null;
  const phase = PHASE[job.status];
  const upload =
    job.status === "UPLOADING" && job.byteSize > 0
      ? Math.min(1, Math.max(0, (job.upload?.offset ?? 0) / job.byteSize))
      : phase === "process"
        ? 1
        : 0;
  const fraction =
    phase === "queue" ? 0.05 : phase === "upload" ? 0.05 + upload * 0.45 : PROCESS_FRACTION[job.status] ?? 0.6;
  return { noteId, phase, fraction, upload };
}

function publishProgress() {
  const next = computeProgress();
  const same =
    next === progress ||
    (next &&
      progress &&
      next.noteId === progress.noteId &&
      next.phase === progress.phase &&
      Math.round(next.fraction * 100) === Math.round(progress.fraction * 100));
  if (same) return;
  progress = next;
  for (const listener of [...progressListeners]) listener();
}

function subscribeProgress(listener: () => void) {
  progressListeners.add(listener);
  return () => {
    progressListeners.delete(listener);
  };
}

function getProgress() {
  return progress;
}

/** Live pipeline progress for the note that is generating, or null. */
export function useGenerationProgress(noteId?: string): GenerationProgress | null {
  const value = useSyncExternalStore(subscribeProgress, getProgress, getProgress);
  if (!value) return null;
  return noteId && value.noteId !== noteId ? null : value;
}
