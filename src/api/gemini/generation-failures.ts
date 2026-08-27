import { notifyNoteCatalogChanged } from "@/api/audio/note-catalog-events";
import { readJson, writeJson } from "@/api/files";

import { generationErrorMessageKey, toMediaGenerationError } from "./errors";
import type { GenerationFailure } from "./types";

const LOCATION = {
  root: "document" as const,
  path: "generation",
  name: "failures.json",
};

/** Stored when generation fails without a note id. */
export const UNSCOPED_GENERATION_FAILURE_ID = "*";

type FailureRecord = GenerationFailure & { at: number };
type FailureMap = Record<string, FailureRecord>;

export type ListedGenerationFailure = {
  noteId: string;
  failure: GenerationFailure;
};

function readFailures(): FailureMap {
  const raw = readJson<unknown>(LOCATION, {});
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return {};
  }

  const next: FailureMap = {};
  for (const [noteId, value] of Object.entries(raw as Record<string, unknown>)) {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      continue;
    }
    const record = value as Record<string, unknown>;
    if (typeof record.code !== "string" || typeof record.message !== "string") {
      continue;
    }
    next[noteId] = {
      code: record.code,
      message: record.message,
      at: typeof record.at === "number" ? record.at : Date.now(),
    };
  }
  return next;
}

function writeFailures(map: FailureMap): void {
  writeJson(LOCATION, map);
}

export function peekGenerationFailure(noteId: string): GenerationFailure | null {
  const record = readFailures()[noteId];
  if (!record) {
    return null;
  }
  return { code: record.code, message: record.message };
}

export function peekGenerationFailureKey(noteId: string) {
  return generationErrorMessageKey(peekGenerationFailure(noteId)?.code);
}

export function listGenerationFailures(): ListedGenerationFailure[] {
  return Object.entries(readFailures())
    .sort((left, right) => left[1].at - right[1].at)
    .map(([noteId, record]) => ({
      noteId,
      failure: { code: record.code, message: record.message },
    }));
}

export function saveGenerationFailure(
  noteId: string,
  error: unknown,
): GenerationFailure {
  const mapped = toMediaGenerationError(error);
  const failure: FailureRecord = {
    code: String(mapped.code),
    message: mapped.message,
    at: Date.now(),
  };
  const map = readFailures();
  map[noteId] = failure;
  writeFailures(map);
  notifyNoteCatalogChanged();
  return { code: failure.code, message: failure.message };
}

export function consumeGenerationFailure(noteId: string): void {
  const map = readFailures();
  if (!(noteId in map)) {
    return;
  }
  delete map[noteId];
  writeFailures(map);
  notifyNoteCatalogChanged();
}
