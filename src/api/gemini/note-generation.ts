import { listNotes, loadNote } from "@/api/audio/recordings";

import { generateWithMedia, resumeGenerationPipeline, startGenerationRuntime } from "./generate-with-media";
import {
    enqueueNoteGenerationRequest,
    type QueuedNoteGeneration
} from "./generation-queue";
import {
    getActiveGenerationJob,
    isNoteGenerationActive,
    isNoteGenerationPending,
} from "./runtime-state";

export type EnqueueNoteGenerationInput = {
  noteId: string;
  audioUri: string;
  sizeBytes: number;
  displayName: string;
  mimeType?: string;
  prompt?: string;
};

function noteNeedsGeneration(noteId: string): boolean {
  const note = loadNote(noteId);
  if (!note) {
    return false;
  }
  return !note.title?.trim() || !note.markdown?.trim();
}

function toQueuedInput(input: EnqueueNoteGenerationInput): QueuedNoteGeneration {
  return {
    noteId: input.noteId,
    localUri: input.audioUri,
    mimeType: input.mimeType ?? "audio/mp4",
    sizeBytes: input.sizeBytes,
    displayName: input.displayName,
    prompt: input.prompt,
    userInitiated: true,
  };
}

/**
 * Starts (or queues) Gemini analysis for a saved recording.
 * Upload, inference, and sidecar writes continue in the background.
 */
export function enqueueNoteGeneration(input: EnqueueNoteGenerationInput): void {
  if (!noteNeedsGeneration(input.noteId)) {
    return;
  }

  if (isNoteGenerationPending(input.noteId)) {
    return;
  }

  const active = getActiveGenerationJob();
  if (
    active &&
    active.phase !== "done" &&
    active.phase !== "failed" &&
    active.noteId &&
    active.noteId !== input.noteId
  ) {
    enqueueNoteGenerationRequest(toQueuedInput(input));
    return;
  }

  void generateWithMedia({
    noteId: input.noteId,
    userInitiated: true,
    file: {
      uri: input.audioUri,
      mimeType: input.mimeType ?? "audio/mp4",
      sizeBytes: input.sizeBytes,
      name: input.displayName,
    },
    prompt: input.prompt,
  }).catch((error) => {
    logBackgroundGenerationFailure("Background analysis failed", input.noteId, error);
  });
}

export { isNoteGenerationActive, isNoteGenerationPending };

function logBackgroundGenerationFailure(
  context: string,
  noteId: string | undefined,
  error: unknown,
): void {
  console.warn(
    `[note-generation] ${context}`,
    noteId ?? "unknown",
    error,
  );
}

/** Starts the generation runtime and resumes in-flight user-initiated analysis. */
export function bootstrapNoteGeneration(): () => void {
  const stop = startGenerationRuntime();
  void resumeGenerationPipeline().catch((error) => {
    logBackgroundGenerationFailure("Failed to resume pipeline", undefined, error);
  });
  return stop;
}

/** Enqueues analysis for notes that were saved before generation was wired up. */
export async function reconcilePendingNoteGenerations(): Promise<void> {
  const notes = await listNotes();
  for (const summary of notes) {
    if (isNoteGenerationPending(summary.id)) {
      continue;
    }

    const note = loadNote(summary.id);
    if (!note?.audio) {
      continue;
    }
    if (note.title?.trim() && note.markdown?.trim()) {
      continue;
    }

    enqueueNoteGeneration({
      noteId: summary.id,
      audioUri: note.audio,
      sizeBytes: summary.sizeBytes,
      displayName: note["recording-file-name"],
    });
  }
}
