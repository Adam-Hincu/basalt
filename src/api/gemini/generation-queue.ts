import { readJson, writeJson } from "@/api/files";

const QUEUE_LOCATION = {
  root: "document" as const,
  path: "generation",
  name: "queue.json",
};

export type QueuedNoteGeneration = {
  noteId: string;
  localUri: string;
  mimeType: string;
  sizeBytes: number;
  displayName: string;
  prompt?: string;
  userInitiated?: boolean;
};

function readQueue(): QueuedNoteGeneration[] {
  const raw = readJson<unknown>(QUEUE_LOCATION, []);
  if (!Array.isArray(raw)) {
    return [];
  }

  return raw.filter((entry): entry is QueuedNoteGeneration => {
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return false;
    }
    const item = entry as Record<string, unknown>;
    return (
      typeof item.noteId === "string" &&
      typeof item.localUri === "string" &&
      typeof item.mimeType === "string" &&
      typeof item.sizeBytes === "number" &&
      typeof item.displayName === "string" &&
      (item.prompt == null || typeof item.prompt === "string") &&
      (item.userInitiated == null || typeof item.userInitiated === "boolean")
    );
  });
}

function writeQueue(queue: QueuedNoteGeneration[]): void {
  writeJson(QUEUE_LOCATION, queue);
}

export function queuedNoteGeneration(noteId: string): QueuedNoteGeneration | undefined {
  return readQueue().find((entry) => entry.noteId === noteId);
}

export function isNoteGenerationQueued(noteId: string): boolean {
  return queuedNoteGeneration(noteId) != null;
}

/** Replaces an existing queue entry for the same note. */
export function enqueueNoteGenerationRequest(
  input: QueuedNoteGeneration,
): void {
  const queue = readQueue().filter((entry) => entry.noteId !== input.noteId);
  queue.push(input);
  writeQueue(queue);
}

export function dequeueNoteGeneration(noteId: string): void {
  writeQueue(readQueue().filter((entry) => entry.noteId !== noteId));
}

export function peekQueuedNoteGeneration(): QueuedNoteGeneration | undefined {
  return readQueue()[0];
}

export function shiftQueuedNoteGeneration(): QueuedNoteGeneration | undefined {
  const queue = readQueue();
  if (queue.length === 0) {
    return undefined;
  }
  const [next, ...rest] = queue;
  writeQueue(rest);
  return next;
}

export function removeQueuedGenerationsForNote(noteId: string): void {
  dequeueNoteGeneration(noteId);
}
