const DAY_MS = 24 * 60 * 60 * 1000;

/** Library inactivity before an unpinned note is moved to trash. */
export const CONTENT_INACTIVITY_MS = 14 * DAY_MS;
/** Audio with no markdown expires sooner — there is nothing else to keep. */
export const AUDIO_ONLY_INACTIVITY_MS = 7 * DAY_MS;
/** Notes that match neither rule (no audio, no markdown). */
export const FALLBACK_INACTIVITY_MS = 14 * DAY_MS;
/** Time in trash before permanent deletion, including pinned notes. */
export const TRASH_TTL_MS = 14 * DAY_MS;

export function noteHasMarkdown(markdown: string | null | undefined): boolean {
  return Boolean(markdown?.trim());
}

/**
 * How long an unpinned library note may sit unopened before auto-trash.
 *
 * - Markdown (content besides audio): 2 weeks
 * - Audio and no markdown: 1 week
 * - Anything else: 2 weeks
 */
export function autoTrashAfterMs(input: {
  markdown: string | null | undefined;
  hasAudio: boolean;
}): number {
  if (noteHasMarkdown(input.markdown)) {
    return CONTENT_INACTIVITY_MS;
  }
  if (input.hasAudio) {
    return AUDIO_ONLY_INACTIVITY_MS;
  }
  return FALLBACK_INACTIVITY_MS;
}

export function shouldAutoTrash(input: {
  pinned: boolean;
  markdown: string | null | undefined;
  hasAudio: boolean;
  lastOpenedAt: number | null;
  createdAt: number;
  now: number;
}): boolean {
  if (input.pinned) {
    return false;
  }

  const start = input.lastOpenedAt ?? input.createdAt;
  return input.now - start >= autoTrashAfterMs(input);
}

export function shouldPermanentlyDelete(input: {
  trashedAt: number;
  now: number;
}): boolean {
  return input.now - input.trashedAt >= TRASH_TTL_MS;
}
