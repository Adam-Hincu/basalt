import { randomNoteEmoji } from "./note-emojis";

/**
 * Compact on-disk sidecar (`{id}.json`). Markdown lives in `{id}.md`;
 * audio lives in `{id}.{ext}`. `audio` is the sibling filename so the link
 * survives document-directory UUID changes. Callers hydrate it to a
 * file URI when presenting a note.
 */
export type NoteMeta = {
  id: string;
  emoji: string;
  title: string | null;
  date: string;
  "recording-file-name": string;
  audio: string | null;
  durationMillis: number;
  pinned: boolean;
  /** Epoch ms of the last time the note screen was opened. Null if never opened. */
  lastOpenedAt: number | null;
  /** Epoch ms when the note entered trash. Null while it is in the library. */
  trashedAt: number | null;
  /** True when `{id}.md` has content. Used by list, retention, and generation. */
  hasMarkdown: boolean;
};

/** Opened note. `audio` is a playable URI; `markdown` is the `{id}.md` body. */
export type NoteRecord = NoteMeta & {
  markdown: string | null;
};

/** List row. No markdown body. */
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
  hasMarkdown: boolean;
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

export function createNoteMeta(input: {
  id: string;
  createdAt: number;
  recordingFileName: string;
  audioFileName: string | null;
  durationMillis?: number;
  hasMarkdown?: boolean;
}): NoteMeta {
  return {
    id: input.id,
    emoji: randomNoteEmoji(),
    title: null,
    date: formatNoteDate(input.createdAt),
    "recording-file-name": input.recordingFileName,
    audio: input.audioFileName,
    durationMillis: Math.max(0, Math.round(input.durationMillis ?? 0)),
    pinned: false,
    lastOpenedAt: null,
    trashedAt: null,
    hasMarkdown: input.hasMarkdown === true,
  };
}

/** New note with an empty body. */
export function createNoteRecord(input: {
  id: string;
  createdAt: number;
  recordingFileName: string;
  audioFileName: string | null;
  durationMillis?: number;
}): NoteRecord {
  return {
    ...createNoteMeta(input),
    markdown: null,
  };
}

export function compareNoteOrder(
  left: { pinned: boolean; createdAt: number },
  right: { pinned: boolean; createdAt: number },
): number {
  if (left.pinned !== right.pinned) {
    return left.pinned ? -1 : 1;
  }
  return right.createdAt - left.createdAt;
}

/** Pinned notes stay at the top; within each group, newest first. */
export function compareNoteSummaries(
  left: NoteSummary,
  right: NoteSummary,
): number {
  return compareNoteOrder(left, right);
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
 * so a sidecar can never point at a different take. Ignores a legacy
 * `markdown` field — the body is `{id}.md`.
 */
export function parseNoteMeta(
  value: unknown,
  linked: {
    id: string;
    audioFileName: string | null;
    recordingFileName: string;
    createdAt: number;
    hasMarkdownFile: boolean;
  },
): { meta: NoteMeta; repaired: boolean } {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {
      meta: createNoteMeta({
        id: linked.id,
        createdAt: linked.createdAt,
        recordingFileName: linked.recordingFileName,
        audioFileName: linked.audioFileName,
        hasMarkdown: linked.hasMarkdownFile,
      }),
      repaired: true,
    };
  }

  const raw = value as Record<string, unknown>;
  const title = nullableString(raw.title);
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
  const hasMarkdownFlag = Object.prototype.hasOwnProperty.call(
    raw,
    "hasMarkdown",
  );

  const meta: NoteMeta = {
    id: linked.id,
    emoji: emoji ?? randomNoteEmoji(),
    title: title === undefined ? null : title,
    date: date ?? formatNoteDate(linked.createdAt),
    "recording-file-name": recordingFileName ?? linked.recordingFileName,
    audio: linked.audioFileName,
    durationMillis,
    pinned: raw.pinned === true,
    lastOpenedAt: hasLastOpenedAt
      ? nullableEpoch(raw.lastOpenedAt)
      : Date.now(),
    trashedAt: nullableEpoch(raw.trashedAt),
    hasMarkdown: linked.hasMarkdownFile,
  };

  const repaired =
    rawId !== linked.id ||
    audio !== linked.audioFileName ||
    emoji == null ||
    date == null ||
    recordingFileName == null ||
    title === undefined ||
    !hasLastOpenedAt ||
    !hasMarkdownFlag ||
    raw.hasMarkdown !== linked.hasMarkdownFile;

  return { meta, repaired };
}

/** Strips presentation fields so a write never embeds markdown. */
export function serializeNoteMeta(meta: NoteMeta): NoteMeta {
  return {
    id: meta.id,
    emoji: meta.emoji,
    title: meta.title,
    date: meta.date,
    "recording-file-name": meta["recording-file-name"],
    audio: meta.audio,
    durationMillis: meta.durationMillis,
    pinned: meta.pinned,
    lastOpenedAt: meta.lastOpenedAt,
    trashedAt: meta.trashedAt,
    hasMarkdown: meta.hasMarkdown,
  };
}

export function toNoteSummary(
  meta: NoteMeta,
  linked: {
    audioUri: string | null;
    createdAt: number;
    sizeBytes: number;
  },
): NoteSummary {
  return {
    id: meta.id,
    emoji: meta.emoji,
    title: meta.title,
    date: meta.date,
    "recording-file-name": meta["recording-file-name"],
    audio: linked.audioUri,
    durationMillis: meta.durationMillis,
    createdAt: linked.createdAt,
    sizeBytes: linked.sizeBytes,
    pinned: meta.pinned,
    hasMarkdown: meta.hasMarkdown,
  };
}

export function toNoteRecord(
  meta: NoteMeta,
  linked: {
    audioUri: string | null;
    markdown: string | null;
  },
): NoteRecord {
  return {
    ...serializeNoteMeta(meta),
    audio: linked.audioUri,
    markdown: linked.markdown,
    hasMarkdown:
      linked.markdown != null
        ? Boolean(linked.markdown.trim())
        : meta.hasMarkdown,
  };
}
