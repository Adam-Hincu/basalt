import { File, Paths } from "expo-file-system";
import { AppState } from "react-native";

import { loadNoteMeta } from "@/api/audio/recordings";
import { getAiLanguageName } from "@/api/settings";

import { applyGenerationResultToNote } from "./apply-to-note";
import {
    apiFetch,
    backgroundJsonPost,
    cancelledError,
    delay,
    isAbortError,
    throwIfAborted,
} from "./client";
import { MediaGenerationError } from "./errors";
import {
    enqueueNoteGenerationRequest,
    peekQueuedNoteGeneration,
    removeQueuedGenerationsForNote,
    shiftQueuedNoteGeneration,
} from "./generation-queue";
import {
    clearJob,
    isOpenJob,
    loadJob,
    newJob,
    patchJob,
    sameMedia,
    type GenerationJob,
} from "./job";
import { resolveMedia } from "./media";
import type {
    GenerateWithMediaInput,
    GenerateWithMediaResult,
} from "./types";
import { ensureTicket, uploadMediaToGemini } from "./upload";

const GENERATE_ATTEMPTS = 48;
const GENERATE_RETRY_MS = 2_000;
const RUNTIME_JOB_MAX_AGE_MS = 48 * 60 * 60 * 1000;

type Runtime = {
  jobId: string;
  localUri: string;
  promise: Promise<GenerateWithMediaResult>;
  controller: AbortController;
};

let runtime: Runtime | null = null;
let appStateSubscription: ReturnType<typeof AppState.addEventListener> | null =
  null;

type ApiErrorBody = {
  error?: { code?: string; message?: string };
};

function linkAbort(signal?: AbortSignal): AbortController {
  const controller = new AbortController();
  if (signal?.aborted) {
    controller.abort();
    return controller;
  }
  signal?.addEventListener("abort", () => controller.abort(), { once: true });
  return controller;
}

function failJob(job: GenerationJob, error: unknown): never {
  const code =
    error instanceof MediaGenerationError ? error.code : "inference_failed";
  const message = error instanceof Error ? error.message : "Generation failed";
  patchJob(job, {
    phase: "failed",
    error: { code, message },
  });
  throw error instanceof MediaGenerationError
    ? error
    : new MediaGenerationError("inference_failed", message, {
        cause: error,
        retryable: true,
      });
}

function noteStillNeedsGeneration(noteId: string): boolean {
  const note = loadNoteMeta(noteId);
  if (!note) {
    return false;
  }
  return !note.title?.trim() || !note.hasMarkdown;
}

async function finalizeJob(
  job: GenerationJob,
  result: GenerateWithMediaResult,
): Promise<void> {
  let current = job;

  if (current.noteId && !current.appliedToNote) {
    try {
      applyGenerationResultToNote(current.noteId, result);
      current = patchJob(current, { appliedToNote: true });
    } catch (error) {
      console.warn("[note-generation] Failed to write note sidecar", current.noteId, error);
      return;
    }
  }

  await cleanupGemini(current);
  clearJob();
  drainNoteGenerationQueue();
}

function drainNoteGenerationQueue(): void {
  const active = loadJob();
  if (active && active.phase !== "done" && active.phase !== "failed") {
    return;
  }
  if (runtime) {
    return;
  }

  while (true) {
    const next = peekQueuedNoteGeneration();
    if (!next) {
      return;
    }

    shiftQueuedNoteGeneration();

    if (!noteStillNeedsGeneration(next.noteId)) {
      continue;
    }

    if (!next.userInitiated) {
      continue;
    }

    void generateWithMedia({
      noteId: next.noteId,
      userInitiated: next.userInitiated,
      file: {
        uri: next.localUri,
        mimeType: next.mimeType,
        sizeBytes: next.sizeBytes,
        name: next.displayName,
      },
      prompt: next.prompt,
    }).catch((error) => {
      console.warn(
        "[note-generation] Queued analysis failed",
        next.noteId,
        error,
      );
    });
    return;
  }
}

function jobMatchesNote(job: GenerationJob, noteId: string): boolean {
  if (job.noteId === noteId) {
    return true;
  }

  const note = loadNoteMeta(noteId);
  if (!note?.audio) {
    return false;
  }
  return sameMedia(job, note.audio);
}

/** Stops background work and drops queue state for a deleted note. */
export async function cancelGenerationForNote(noteId: string): Promise<void> {
  removeQueuedGenerationsForNote(noteId);

  const job = loadJob();
  if (!job || !jobMatchesNote(job, noteId)) {
    return;
  }

  if (runtime?.jobId === job.id) {
    runtime.controller.abort();
    try {
      await runtime.promise;
    } catch {
      // Cancelled or replaced.
    }
    return;
  }

  if (isOpenJob(job)) {
    await cleanupGemini(job);
  }
  clearJob();
  drainNoteGenerationQueue();
}

async function cleanupGemini(job: GenerationJob): Promise<void> {
  if (!job.ticket || !job.geminiFileName) {
    return;
  }
  if ((job.ticketExpiresAt ?? Infinity) <= Date.now()) {
    return;
  }
  try {
    await apiFetch("/api/cleanup", {
      method: "POST",
      timeoutMs: 20_000,
      body: JSON.stringify({
        ticket: job.ticket,
        fileName: job.geminiFileName,
        mimeType: job.mimeType,
      }),
    });
  } catch {
    // Generate result is already safe. Cleanup is best-effort.
  }
}

async function infer(
  job: GenerationJob,
  signal?: AbortSignal,
): Promise<GenerateWithMediaResult> {
  if (!job.ticket || !job.geminiFileName || !job.geminiFileUri) {
    throw new MediaGenerationError(
      "inference_failed",
      "Upload completed without a Gemini file reference",
    );
  }

  let current = patchJob(job, { phase: "generating" });
  current = await ensureTicket(current, signal);

  for (let attempt = 0; attempt < GENERATE_ATTEMPTS; attempt += 1) {
    throwIfAborted(signal);

    try {
      const response = await backgroundJsonPost(
        "/api/generate",
        {
          ticket: current.ticket,
          fileName: current.geminiFileName,
          fileUri: current.geminiFileUri,
          mimeType: current.mimeType,
          prompt: current.prompt,
          language: getAiLanguageName(),
        },
        signal,
      );

      if (response.status === 401) {
        current = await ensureTicket({ ...current, ticketExpiresAt: 0 }, signal);
        continue;
      }

      if (response.status === 202) {
        await delay(GENERATE_RETRY_MS, signal);
        continue;
      }

      const payload = response.json as GenerateWithMediaResult & ApiErrorBody;
      if (response.status < 200 || response.status >= 300) {
        const code = payload.error?.code ?? "inference_failed";
        const retryable =
          response.status === 408 ||
          response.status === 429 ||
          response.status >= 500;
        const error = new MediaGenerationError(
          code,
          payload.error?.message ?? "The API request failed",
          { status: response.status, retryable },
        );
        if (retryable) {
          await delay(GENERATE_RETRY_MS * Math.min(attempt + 1, 5), signal);
          continue;
        }
        throw error;
      }

      if (!payload.title?.trim() || !payload.markdown?.trim()) {
        await delay(GENERATE_RETRY_MS, signal);
        continue;
      }

      return {
        title: payload.title.trim(),
        markdown: payload.markdown.trim(),
        model: payload.model,
      };
    } catch (error) {
      if (isAbortError(error, signal)) {
        throw cancelledError(error);
      }
      const retryable =
        error instanceof MediaGenerationError ? error.retryable : true;
      if (!retryable || attempt >= GENERATE_ATTEMPTS - 1) {
        throw error;
      }
      await delay(GENERATE_RETRY_MS * Math.min(attempt + 1, 5), signal);
    }
  }

  throw new MediaGenerationError(
    "timeout",
    "Gemini is still processing the file",
    { retryable: true },
  );
}

async function executeJob(
  job: GenerationJob,
  options: {
    recoverExisting: boolean;
    signal?: AbortSignal;
    onProgress?: GenerateWithMediaInput["onProgress"];
  },
): Promise<GenerateWithMediaResult> {
  let current = job;

  try {
    if (current.phase === "done" && current.result?.markdown) {
      return current.result;
    }

    if (current.phase !== "uploaded" && current.phase !== "generating") {
      const uploaded = await uploadMediaToGemini({
        job: current,
        recoverExisting: options.recoverExisting,
        signal: options.signal,
        onProgress: options.onProgress,
      });
      current = uploaded.job;
    } else if (current.geminiFileName && current.geminiFileUri) {
      options.onProgress?.({
        bytesSent: current.sizeBytes,
        totalBytes: current.sizeBytes,
      });
    } else {
      const uploaded = await uploadMediaToGemini({
        job: current,
        recoverExisting: true,
        signal: options.signal,
        onProgress: options.onProgress,
      });
      current = uploaded.job;
    }

    const result = await infer(current, options.signal);
    current = patchJob(current, { phase: "done", result, error: undefined });
    await finalizeJob(current, result);
    return result;
  } catch (error) {
    if (isAbortError(error, options.signal)) {
      await cleanupGemini(current);
      clearJob();
      drainNoteGenerationQueue();
      throw cancelledError(error);
    }

    const retryable =
      error instanceof MediaGenerationError ? error.retryable : true;
    if (!retryable) {
      await cleanupGemini(current);
      failJob(current, error);
    }

    patchJob(current, {
      error: {
        code: error instanceof MediaGenerationError ? error.code : "network",
        message: error instanceof Error ? error.message : "Generation failed",
      },
    });
    throw error;
  }
}

function startRun(
  job: GenerationJob,
  options: {
    recoverExisting: boolean;
    signal?: AbortSignal;
    onProgress?: GenerateWithMediaInput["onProgress"];
  },
): Promise<GenerateWithMediaResult> {
  if (runtime?.jobId === job.id) {
    return runtime.promise;
  }

  const controller = linkAbort(options.signal);
  const promise = executeJob(job, {
    recoverExisting: options.recoverExisting,
    signal: controller.signal,
    onProgress: options.onProgress,
  }).finally(() => {
    if (runtime?.jobId === job.id) {
      runtime = null;
    }
    drainNoteGenerationQueue();
  });
  runtime = { jobId: job.id, localUri: job.localUri, promise, controller };
  return promise;
}

async function abandonOpenJob(job: GenerationJob): Promise<void> {
  if (runtime?.jobId === job.id) {
    runtime.controller.abort();
    try {
      await runtime.promise;
    } catch {
      // Replaced by a newer request.
    }
  }
  await cleanupGemini(job);
  clearJob();
}

/**
 * Continues a persisted generation. iOS may finish the native upload while
 * the app is gone; this picks up from Gemini's acknowledged offset.
 */
export async function resumePendingGeneration(options?: {
  signal?: AbortSignal;
  onProgress?: GenerateWithMediaInput["onProgress"];
}): Promise<GenerateWithMediaResult | null> {
  const job = loadJob();
  if (!job) {
    drainNoteGenerationQueue();
    return null;
  }

  if (job.phase === "done" && job.result?.markdown) {
    if (!job.appliedToNote) {
      await finalizeJob(job, job.result);
    } else {
      await cleanupGemini(job);
      clearJob();
      drainNoteGenerationQueue();
    }
    return job.result;
  }

  if (job.phase === "failed") {
    clearJob();
    drainNoteGenerationQueue();
    return null;
  }

  if (!job.userInitiated) {
    await cleanupGemini(job);
    clearJob();
    drainNoteGenerationQueue();
    return null;
  }

  if (Date.now() - job.createdAt > RUNTIME_JOB_MAX_AGE_MS) {
    await cleanupGemini(job);
    clearJob();
    drainNoteGenerationQueue();
    return null;
  }

  const source = new File(job.localUri);
  if (!source.exists) {
    await cleanupGemini(job);
    clearJob();
    drainNoteGenerationQueue();
    return null;
  }

  if (runtime && runtime.jobId === job.id) {
    return runtime.promise;
  }

  return startRun(job, {
    recoverExisting: true,
    signal: options?.signal,
    onProgress: options?.onProgress,
  });
}

function sweepTempFiles(): void {
  try {
    const items = Paths.cache.list();
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    for (const item of items) {
      if (!(item instanceof File)) {
        continue;
      }
      if (
        !item.name.startsWith("basalt-api-") &&
        !item.name.startsWith("basalt-upload-")
      ) {
        continue;
      }
      const modified = item.lastModified ?? item.modificationTime ?? 0;
      if (modified > 0 && modified < cutoff) {
        item.delete();
      }
    }
  } catch {
    // ignore
  }
}

/** Call once from the root layout so a killed upload is resumed on next launch. */
export function startGenerationRuntime(): () => void {
  sweepTempFiles();
  if (!appStateSubscription) {
    appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        void resumeGenerationPipeline().catch((error) => {
          console.warn("[note-generation] Failed to resume on foreground", error);
        });
      }
    });
  }
  return () => {
    appStateSubscription?.remove();
    appStateSubscription = null;
  };
}

/** Resumes persisted work, then processes any queued note generations. */
export function resumeGenerationPipeline(): Promise<void> {
  return resumePendingGeneration()
    .catch((error) => {
      console.warn("[note-generation] Failed to resume pending generation", error);
      return null;
    })
    .then(() => undefined)
    .finally(() => {
      drainNoteGenerationQueue();
    });
}

export function getPendingGeneration(): GenerationJob | null {
  const job = loadJob();
  if (!job) {
    return null;
  }
  if (isOpenJob(job)) {
    return job;
  }
  if (job.phase === "done" && job.result?.markdown && !job.appliedToNote) {
    return job;
  }
  return null;
}

/** True when a previous run died and the local file is no longer resumable. */
export function consumeInterruptedUpload(): boolean {
  const job = loadJob();
  if (!job || !isOpenJob(job)) {
    return false;
  }
  const file = new File(job.localUri);
  if (file.exists) {
    return false;
  }
  clearJob();
  return true;
}

/**
 * Input a local media file; output Gemini's response.
 * The byte upload uses an iOS background URLSession and survives leaving the app.
 */
export async function generateWithMedia(
  input: GenerateWithMediaInput,
): Promise<GenerateWithMediaResult> {
  const media = resolveMedia(input.file);
  const existing = loadJob();

  if (runtime && runtime.localUri === media.uri) {
    return runtime.promise;
  }

  if (runtime && runtime.localUri !== media.uri) {
    const activeJob = loadJob();
    const deferForOtherNote =
      input.noteId != null &&
      activeJob?.noteId != null &&
      activeJob.noteId !== input.noteId;

    if (deferForOtherNote && input.noteId) {
      enqueueNoteGenerationRequest({
        noteId: input.noteId,
        localUri: media.uri,
        mimeType: media.mimeType,
        sizeBytes: media.sizeBytes,
        displayName: media.name,
        prompt: input.prompt,
        userInitiated: input.userInitiated,
      });
      return runtime.promise;
    }

    runtime.controller.abort();
    try {
      await runtime.promise;
    } catch {
      // Replaced by this request.
    }
    runtime = null;
  } else if (runtime) {
    runtime = null;
  }

  if (existing && !sameMedia(existing, media.uri) && isOpenJob(existing)) {
    if (
      input.noteId &&
      existing.noteId &&
      input.noteId !== existing.noteId
    ) {
      enqueueNoteGenerationRequest({
        noteId: input.noteId,
        localUri: media.uri,
        mimeType: media.mimeType,
        sizeBytes: media.sizeBytes,
        displayName: media.name,
        prompt: input.prompt,
        userInitiated: input.userInitiated,
      });
      return startRun(existing, {
        recoverExisting: true,
        signal: input.signal,
        onProgress: input.onProgress,
      });
    }
    await abandonOpenJob(existing);
  }

  if (existing && sameMedia(existing, media.uri) && isOpenJob(existing)) {
    if (input.noteId && !existing.noteId) {
      patchJob(existing, { noteId: input.noteId });
    }
    return startRun(
      input.noteId && !existing.noteId
        ? { ...existing, noteId: input.noteId }
        : existing,
      {
        recoverExisting: true,
        signal: input.signal,
        onProgress: input.onProgress,
      },
    );
  }

  if (
    existing?.phase === "done" &&
    existing.result?.markdown &&
    sameMedia(existing, media.uri)
  ) {
    const result = existing.result;
    if (!existing.appliedToNote) {
      await finalizeJob(existing, result);
    } else {
      await cleanupGemini(existing);
      clearJob();
      drainNoteGenerationQueue();
    }
    return result;
  }

  const job = newJob({
    localUri: media.uri,
    mimeType: media.mimeType,
    sizeBytes: media.sizeBytes,
    displayName: media.name,
    prompt: input.prompt,
    noteId: input.noteId,
    userInitiated: input.userInitiated,
  });
  patchJob(job, { phase: "session" });

  return startRun(job, {
    recoverExisting: false,
    signal: input.signal,
    onProgress: input.onProgress,
  });
}
