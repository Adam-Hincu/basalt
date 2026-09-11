import { parse, toInlineText, type MarkdownBlock } from "@/api/markdown";

export type GeneratedNoteParts = {
  title: string | null;
  description: string | null;
  body: string;
};

function plain(block: MarkdownBlock): string {
  const text = toInlineText(block).trim();
  return text.length > 0 ? text : "";
}

/**
 * Pulls heading copy out of generated markdown so the note page can reveal it
 * without changing list metadata.
 */
export function splitGeneratedNote(source: string): GeneratedNoteParts {
  const blocks = parse(source).tree.children;
  let index = 0;
  let title: string | null = null;
  let description: string | null = null;

  if (blocks[0]?.type === "Heading") {
    title = plain(blocks[0]) || null;
    index = 1;
  }

  if (blocks[index]?.type === "Paragraph") {
    description = plain(blocks[index]) || null;
    index += 1;
  }

  const bodyStart = blocks[index]?.range.start ?? source.length;
  return {
    title,
    description,
    body: source.slice(bodyStart).trim(),
  };
}
