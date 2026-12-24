export type Notes = { title?: string; description: string; content: string };

const TITLE_MAX = 120;
const DESCRIPTION_MAX = 600;
const PREVIEW_MAX = 200;

const heading = /^# +\S.*$/;

/** A line of Markdown as plain text. */
const plain = (text: string) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(?:[-*+]|\d+\.|>)\s+/, "")
    .replace(/[*_`~]/g, "")
    .replace(/\s+/g, " ")
    .trim();

function clip(text: string, max: number) {
  const characters = Array.from(text);
  if (characters.length <= max) return text;
  return `${characters.slice(0, max - 1).join("").trimEnd()}…`;
}

/** The first line of actual text, for the sidebar. */
function preview(markdown: string) {
  const line = markdown
    .split("\n")
    .find((each) => !/^\s*(#|\||-{3,}|```)/.test(each) && plain(each));
  return clip(plain(line ?? ""), PREVIEW_MAX);
}

/** The first heading and what is under it, if the text starts with one. */
function firstSection(markdown: string) {
  const lines = markdown.trim().split("\n");
  if (!heading.test(lines[0] ?? "")) return null;
  const end = lines.findIndex((line, index) => index > 0 && heading.test(line));
  const stop = end === -1 ? lines.length : end;
  return {
    body: lines.slice(1, stop).join("\n").trim(),
    rest: lines.slice(stop).join("\n").trim(),
  };
}

/**
 * The server starts with a title and a summary, each under its own heading, in
 * the language of the notes. The page shows both at the top already, so they
 * leave the text. With custom rules it can look different, and then stays whole.
 */
export function readNotes(markdown: string): Notes {
  const whole = markdown.trim();
  const first = firstSection(whole);
  const isTitle =
    first &&
    first.rest &&
    first.body &&
    !first.body.includes("\n") &&
    Array.from(first.body).length <= TITLE_MAX;
  if (!isTitle) return { description: preview(whole), content: whole };

  const title = plain(first.body);
  const second = firstSection(first.rest);
  if (
    second?.body &&
    second.rest &&
    !second.body.includes("\n\n") &&
    !/^\s*(?:[-*+]|\d+\.|\|)/m.test(second.body) &&
    Array.from(second.body).length <= DESCRIPTION_MAX
  ) {
    return { title, description: plain(second.body), content: second.rest };
  }
  return { title, description: preview(first.rest), content: first.rest };
}
