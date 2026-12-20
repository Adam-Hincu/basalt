/**
 * Splits the server's Markdown into the note title, a one-paragraph preview,
 * and the body that the note screen renders.
 *
 * The server prompt asks for `# Title`, `# Summary`, `# Transcript`, … but the
 * model writes headings in the recording's language, so this works on
 * structure (first H1 section is the title, second is the summary), not on
 * heading text.
 */
export type ParsedResult = {
  title: string;
  summary: string;
  body: string;
};

const MAX_TITLE = 120;
const MAX_SUMMARY = 280;

export function parseResult(markdown: string): ParsedResult {
  const text = (markdown ?? "").replace(/\r\n?/g, "\n").trim();
  const sections = splitH1(text);

  if (sections.length === 0) {
    const firstLine = text.split("\n").find((line) => line.trim()) ?? "";
    return {
      title: clip(stripInline(firstLine.replace(/^#+\s*/, "")), MAX_TITLE),
      summary: clip(firstParagraph(text.split("\n").slice(1).join("\n")), MAX_SUMMARY),
      body: text,
    };
  }

  const [first, ...rest] = sections;
  const titleLine = firstContentLine(first.content) ?? first.heading;
  const title = clip(stripInline(titleLine.replace(/^#+\s*/, "")), MAX_TITLE);
  const summarySection = rest[0];
  const summary = summarySection ? clip(firstParagraph(summarySection.content), MAX_SUMMARY) : "";
  const preamble = first.preamble.trim();
  // The transcript is the longest and least skimmable section: read it last.
  const ordered = [
    ...rest.filter((section) => !isTranscript(section)),
    ...rest.filter(isTranscript),
  ];
  const body = [preamble, ...ordered.map((section) => section.raw.trim())].filter(Boolean).join("\n\n");

  return { title, summary, body: body || text };
}

function isTranscript(section: Section): boolean {
  // Also matches common translations (Transcripción, Transkript, Trascrizione, …).
  return /^(transcri|transkri|trascri)/i.test(stripInline(section.heading).trim());
}

type Section = { heading: string; content: string; raw: string; preamble: string };

function splitH1(text: string): Section[] {
  const lines = text.split("\n");
  const sections: Section[] = [];
  let preamble: string[] = [];
  let current: { heading: string; lines: string[]; raw: string[] } | null = null;
  let fence: string | null = null;

  for (const line of lines) {
    const fenceMatch = line.match(/^\s*(```+|~~~+)/);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1][0];
      else if (fenceMatch[1][0] === fence) fence = null;
    }
    const h1 = fence === null && /^#\s+\S/.test(line);
    if (h1) {
      if (current) sections.push(close(current, sections.length === 0 ? preamble : []));
      current = { heading: line.replace(/^#\s+/, "").trim(), lines: [], raw: [line] };
      continue;
    }
    if (current) {
      current.lines.push(line);
      current.raw.push(line);
    } else {
      preamble.push(line);
    }
  }
  if (current) sections.push(close(current, sections.length === 0 ? preamble : []));
  return sections;
}

function close(
  section: { heading: string; lines: string[]; raw: string[] },
  preamble: string[],
): Section {
  return {
    heading: section.heading,
    content: section.lines.join("\n"),
    raw: section.raw.join("\n"),
    preamble: preamble.join("\n"),
  };
}

function firstContentLine(content: string): string | null {
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) return trimmed;
  }
  return null;
}

function firstParagraph(content: string): string {
  const paragraphs = content
    .split(/\n\s*\n/)
    .map((block) => block.trim())
    .filter((block) => block && !/^#/.test(block) && !/^(-{3,}|\*{3,}|_{3,})$/.test(block));
  const paragraph = paragraphs[0] ?? "";
  return stripInline(
    paragraph
      .split("\n")
      .map((line) => line.replace(/^\s*(?:[-*+]|\d+[.)]|>)\s+/, "").trim())
      .join(" "),
  );
}

/** Removes the inline Markdown that would show as raw characters in a plain-text preview. */
export function stripInline(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(.+?)\1/g, "$2")
    .replace(/(\*|_)(.+?)\1/g, "$2")
    .replace(/~~(.+?)~~/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

function clip(value: string, max: number): string {
  if (value.length <= max) return value;
  const cut = value.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
