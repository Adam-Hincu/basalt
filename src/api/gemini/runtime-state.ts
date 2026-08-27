import { isOpenJob, loadJob, sameMedia, type GenerationJob } from "./job";
import {
  isNoteGenerationQueued,
  queuedNoteGeneration,
} from "./generation-queue";

export function getActiveGenerationJob(): GenerationJob | null {
  return loadJob();
}

export function isNoteGenerationActive(noteId: string): boolean {
  const job = loadJob();
  if (!job?.noteId || job.noteId !== noteId) {
    return false;
  }
  return isOpenJob(job);
}

export function isGenerationBusyForOtherNote(noteId: string): boolean {
  const job = loadJob();
  if (!job || job.phase === "failed" || job.phase === "done") {
    return false;
  }
  return job.noteId != null && job.noteId !== noteId;
}

export function isGenerationBusyForOtherMedia(localUri: string): boolean {
  const job = loadJob();
  if (!job || job.phase === "failed" || job.phase === "done") {
    return false;
  }
  return !sameMedia(job, localUri);
}

export function isNoteGenerationPending(noteId: string): boolean {
  return isNoteGenerationActive(noteId) || isNoteGenerationQueued(noteId);
}

export function pendingGenerationForNote(noteId: string): GenerationJob | null {
  const job = loadJob();
  if (!job?.noteId || job.noteId !== noteId) {
    return null;
  }
  return job;
}

export function queuedGenerationForNote(noteId: string) {
  return queuedNoteGeneration(noteId);
}
