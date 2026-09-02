export type Line = {
  text: string;
  start: number;
  eol: number;
};

export function normalizeMarkdown(input: unknown): string {
  let source = typeof input === "string" ? input : "";
  if (source.charCodeAt(0) === 0xfeff) {
    source = source.slice(1);
  }
  return source.replace(/\0/g, "\uFFFD").replace(/\r\n|\r/g, "\n");
}

export function splitLines(source: string): Line[] {
  if (source.length === 0) {
    return [{ text: "", start: 0, eol: 0 }];
  }

  const lines: Line[] = [];
  let start = 0;
  for (let i = 0; i < source.length; i++) {
    if (source.charCodeAt(i) === 10) {
      lines.push({ text: source.slice(start, i), start, eol: i });
      start = i + 1;
    }
  }
  if (start < source.length) {
    lines.push({ text: source.slice(start), start, eol: source.length });
  }
  return lines;
}

export function skipColumns(
  text: string,
  from: number,
  maxColumns: number,
): { index: number; columns: number } {
  let i = from;
  let columns = 0;
  while (i < text.length && columns < maxColumns) {
    const code = text.charCodeAt(i);
    if (code === 32) {
      columns += 1;
      i += 1;
    } else if (code === 9) {
      const add = 4 - (columns % 4);
      columns = Math.min(maxColumns, columns + add);
      i += 1;
    } else {
      break;
    }
  }
  return { index: i, columns };
}

export function leadingColumns(text: string): { index: number; columns: number } {
  return skipColumns(text, 0, Number.POSITIVE_INFINITY);
}

export function isBlankLine(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    if (code !== 32 && code !== 9) {
      return false;
    }
  }
  return true;
}

export function trimEndSpaces(text: string): string {
  let end = text.length;
  while (end > 0) {
    const code = text.charCodeAt(end - 1);
    if (code !== 32 && code !== 9) {
      break;
    }
    end -= 1;
  }
  return text.slice(0, end);
}

export function countTrailingSpaces(text: string): number {
  let n = 0;
  for (let i = text.length - 1; i >= 0; i--) {
    const code = text.charCodeAt(i);
    if (code !== 32 && code !== 9) {
      break;
    }
    n += 1;
  }
  return n;
}

const escapable = new Set("!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~");

export function unescapeMarkdown(text: string): string {
  let out = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\" && i + 1 < text.length && escapable.has(text[i + 1])) {
      out += text[i + 1];
      i += 1;
    } else {
      out += ch;
    }
  }
  return out;
}

export function normalizeLabel(label: string): string {
  return label.trim().replace(/[ \t\n]+/g, " ").toLowerCase();
}

export type LinkRefDef = {
  url: string;
  title?: string;
};

export function range(start: number, end: number) {
  return { start, end: Math.max(start, end) };
}
