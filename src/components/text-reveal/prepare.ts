export type TextRevealPiece =
  | { kind: "word"; text: string; delay: number }
  | { kind: "break" };

export type PreparedTextReveal = {
  pieces: readonly TextRevealPiece[];
  wordCount: number;
};

/** Seconds between words — sequential, not a compressed paragraph wave. */
export const TEXT_REVEAL_STAGGER = 0.04;

export function prepareTextReveal(text: string): PreparedTextReveal {
  const source = text.replace(/\r\n/g, "\n");
  if (source.length === 0) {
    return { pieces: [], wordCount: 0 };
  }

  const pieces: TextRevealPiece[] = [];
  let wordCount = 0;
  const lines = source.split("\n");

  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    if (lineIndex > 0) {
      pieces.push({ kind: "break" });
    }

    const chunks = lines[lineIndex].match(/\S+\s*/g);
    if (!chunks) continue;

    for (const chunk of chunks) {
      pieces.push({
        kind: "word",
        text: chunk,
        delay: wordCount * TEXT_REVEAL_STAGGER,
      });
      wordCount += 1;
    }
  }

  return { pieces, wordCount };
}

/** Delay before the next reveal should start, after this copy's last word. */
export function textRevealPlayDuration(text: string): number {
  return prepareTextReveal(text).wordCount * TEXT_REVEAL_STAGGER;
}
