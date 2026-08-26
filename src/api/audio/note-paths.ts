import { normalizeExtension } from "../files";
import { DEFAULT_AUDIO_EXTENSION } from "./format";

export const RECORDINGS_DIR = "recordings";
export const TRASH_DIR = "trash";
export const CATALOG_DIRS = [RECORDINGS_DIR, TRASH_DIR] as const;
export type NoteDirectory = (typeof CATALOG_DIRS)[number];

/**
 * On-disk layout (under the document directory):
 *
 *   recordings/catalog.json   compact list rows (no markdown body)
 *   recordings/{id}.json      small note meta
 *   recordings/{id}.md        markdown body (omitted when empty)
 *   recordings/{id}.{ext}     audio (`.m4a` for recordings; original ext for imports)
 *   trash/                    same three files + catalog.json
 */
export const CATALOG_NAME = "catalog.json";
export const META_EXTENSION = ".json";
export const MARKDOWN_EXTENSION = ".md";

const AUTO_RECORDING_PREFIX = "recording";
const AUTO_RECORDING_PAD = 3;
const AUTO_RECORDING_PATTERN = /^recording-(\d+)$/i;

export function audioFileName(
  id: string,
  extension: string = DEFAULT_AUDIO_EXTENSION,
): string {
  return `${id}${normalizeExtension(extension)}`;
}

export function metaFileName(id: string): string {
  return `${id}${META_EXTENSION}`;
}

export function markdownFileName(id: string): string {
  return `${id}${MARKDOWN_EXTENSION}`;
}

export function recordingNumberFromName(name: string): number | null {
  const match = AUTO_RECORDING_PATTERN.exec(name.trim());
  if (!match) {
    return null;
  }
  return Number(match[1]);
}

export function formatRecordingId(index: number): string {
  return `${AUTO_RECORDING_PREFIX}-${String(index).padStart(AUTO_RECORDING_PAD, "0")}`;
}

/** Prefer generated title; fall back to Recording-001 style labels. */
export function formatRecordingLabel(id: string): string {
  const number = recordingNumberFromName(id);
  if (number == null) {
    return id;
  }
  return `Recording-${String(number).padStart(AUTO_RECORDING_PAD, "0")}`;
}

export function nextRecordingStem(existingIds: readonly string[]): string {
  let max = 0;
  for (const id of existingIds) {
    const number = recordingNumberFromName(id);
    if (number != null) {
      max = Math.max(max, number);
    }
  }
  return formatRecordingId(max + 1);
}
