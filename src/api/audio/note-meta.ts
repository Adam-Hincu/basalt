import { randomNoteEmoji } from "./note-emojis";

/**
 * On-disk note schema. Matches `src/pages/home/place-holder.json`.
 *
 * `audio` is stored as the sibling filename (`{id}.m4a`) so the link
 * survives document-directory UUID changes. Callers hydrate it to a
 * file URI when presenting a note.
 */
export type NoteRecord = {
  id: string;
  emoji: string;
  title: string | null;
  date: string;
  markdown: string | null;
  "recording-file-name": string;
  audio: string | null;
  durationMillis: number;
  pinned: boolean;
  /** Epoch ms of the last time the note screen was opened. Null if never opened. */
  lastOpenedAt: number | null;
  /** Epoch ms when the note entered trash. Null while it is in the library. */
  trashedAt: number | null;
};

/** List row. Omits markdown so the catalog stays small. */
export type NoteSummary = {
  id: string;
  emoji: string;
  title: string | null;
  date: string;
  "recording-file-name": string;
  audio: string | null;
  durationMillis: number;
  createdAt: number;
  sizeBytes: number;
  pinned: boolean;
};

/** Prefer generated title; fall back to the recording file name. */
export function noteTitle(
  note: Pick<NoteRecord | NoteSummary, "title" | "recording-file-name">,
): string {
  const title = note.title?.trim();
  return title || note["recording-file-name"];
}

const NOTE_DATE_FORMAT: Intl.DateTimeFormatOptions = {
  month: "short",
  day: "numeric",
  year: "numeric",
};

/** Formats a timestamp like the reference schema (`Aug 21, 2026`). */
export function formatNoteDate(epochMs: number, locale?: string): string {
  const tag = locale ?? Intl.DateTimeFormat().resolvedOptions().locale;
  return new Intl.DateTimeFormat(tag, NOTE_DATE_FORMAT).format(
    new Date(epochMs),
  );
}

export function createNoteRecord(input: {
  id: string;
  createdAt: number;
  recordingFileName: string;
  audioFileName: string | null;
  durationMillis?: number;
}): NoteRecord {
  return {
    id: input.id,
    emoji: randomNoteEmoji(),
    title: null,
    date: formatNoteDate(input.createdAt),
    markdown: null,
    "recording-file-name": input.recordingFileName,
    audio: input.audioFileName,
    durationMillis: Math.max(0, Math.round(input.durationMillis ?? 0)),
    pinned: false,
    lastOpenedAt: null,
    trashedAt: null,
  };
}

/** Pinned notes stay at the top; within each group, newest first. */
export function compareNoteSummaries(left: NoteSummary, right: NoteSummary): number {
  if (left.pinned !== right.pinned) {
    return left.pinned ? -1 : 1;
  }
  return right.createdAt - left.createdAt;
}

function nullableString(value: unknown): string | null | undefined {
  if (value === null) {
    return null;
  }
  if (typeof value === "string") {
    return value;
  }
  return undefined;
}

function nullableEpoch(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  return null;
}

/**
 * Reads a note JSON object. Filename stem always wins for `id` and `audio`
 * so a sidecar can never point at a different take.
 */
export function parseNoteRecord(
  value: unknown,
  linked: {
    id: string;
    audioFileName: string | null;
    recordingFileName: string;
    createdAt: number;
  },
): { record: NoteRecord; repaired: boolean } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      record: createNoteRecord({
        id: linked.id,
        createdAt: linked.createdAt,
        recordingFileName: linked.recordingFileName,
        audioFileName: linked.audioFileName,
      }),
      repaired: true,
    };
  }

  const raw = value as Record<string, unknown>;
  const title = nullableString(raw.title);
  const markdown = nullableString(raw.markdown);
  const audio = nullableString(raw.audio);
  const emoji = typeof raw.emoji === "string" && raw.emoji ? raw.emoji : null;
  const date = typeof raw.date === "string" && raw.date ? raw.date : null;
  const recordingFileName =
    typeof raw["recording-file-name"] === "string" &&
    raw["recording-file-name"].trim()
      ? raw["recording-file-name"].trim()
      : null;
  const rawId = typeof raw.id === "string" ? raw.id.trim() : "";
  const durationMillis =
    typeof raw.durationMillis === "number" && Number.isFinite(raw.durationMillis)
      ? Math.max(0, Math.round(raw.durationMillis))
      : 0;
  const hasLastOpenedAt = Object.prototype.hasOwnProperty.call(
    raw,
    "lastOpenedAt",
  );

  const record: NoteRecord = {
    id: linked.id,
    emoji: emoji ?? randomNoteEmoji(),
    title: title === undefined ? null : title,
    date: date ?? formatNoteDate(linked.createdAt),
    markdown: markdown === undefined ? null : markdown,
    "recording-file-name": recordingFileName ?? linked.recordingFileName,
    audio: linked.audioFileName,
    durationMillis,
    pinned: raw.pinned === true,
    lastOpenedAt: hasLastOpenedAt
      ? nullableEpoch(raw.lastOpenedAt)
      : Date.now(),
    trashedAt: nullableEpoch(raw.trashedAt),
  };

  const repaired =
    rawId !== linked.id ||
    audio !== linked.audioFileName ||
    emoji == null ||
    date == null ||
    recordingFileName == null ||
    title === undefined ||
    markdown === undefined ||
    !hasLastOpenedAt;

  return { record, repaired };
}

export function toNoteSummary(
  record: NoteRecord,
  linked: {
    audioUri: string | null;
    createdAt: number;
    sizeBytes: number;
  },
): NoteSummary {
  return {
    id: record.id,
    emoji: record.emoji,
    title: record.title,
    date: record.date,
    "recording-file-name": record["recording-file-name"],
    audio: linked.audioUri,
    durationMillis: record.durationMillis,
    createdAt: linked.createdAt,
    sizeBytes: linked.sizeBytes,
    pinned: record.pinned,
  };
}

export function toNoteRecord(
  record: NoteRecord,
  audioUri: string | null,
): NoteRecord {
  return {
    ...record,
    audio: audioUri,
  };
}
