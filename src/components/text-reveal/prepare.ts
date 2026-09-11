export type PreparedTextReveal = {
  lines: readonly TextRevealLine[];
  lineCount: number;
};

export type TextRevealLine = {
  kind: "text" | "break";
  text: string;
  delay: number;
};

/** Seconds between rows — sequential, not a compressed paragraph wave. */
export const TEXT_REVEAL_STAGGER = 0.04;

export function prepareTextReveal(text: string): PreparedTextReveal {
  const source = text.replace(/\r\n/g, "\n");
  if (source.length === 0) {
    return { lines: [], lineCount: 0 };
  }

  const lines = source.split("\n").map((raw, index) => ({
    kind: raw.length === 0 ? ("break" as const) : ("text" as const),
    text: raw,
    delay: index * TEXT_REVEAL_STAGGER,
  }));

  return {
    lines,
    lineCount: lines.filter((line) => line.kind !== "break").length,
  };
}
