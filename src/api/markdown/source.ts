export function normalizeMarkdown(input: unknown): string {
  let source = typeof input === "string" ? input : "";
  if (source.charCodeAt(0) === 0xfeff) {
    source = source.slice(1);
  }
  return source.replace(/\0/g, "\uFFFD").replace(/\r\n|\r/g, "\n");
}

export function range(start: number, end: number) {
  return { start, end: Math.max(start, end) };
}
