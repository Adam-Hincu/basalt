/**
 * Emojis assigned to new notes. Edit this list to change the pool;
 * one is chosen at random when a recording is saved.
 */
export const NOTE_EMOJIS: readonly string[] = [
  "📝",
  "🎤",
  "🎧",
  "💬",
  "📌",
  "💡",
  "⭐",
  "🎯",
  "📎",
  "🗒️",
  "🎵",
  "📣",
  "🧠",
  "📚",
  "✨",
  "🗂️",
  "🗓️",
  "📍",
];

const FALLBACK_EMOJI = "📝";

/** Picks a random emoji from `NOTE_EMOJIS`. */
export function randomNoteEmoji(): string {
  if (NOTE_EMOJIS.length === 0) {
    return FALLBACK_EMOJI;
  }

  const index = Math.floor(Math.random() * NOTE_EMOJIS.length);
  return NOTE_EMOJIS[index] ?? FALLBACK_EMOJI;
}
