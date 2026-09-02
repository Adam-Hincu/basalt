import type {
  DocumentNode,
  MarkdownBlock,
  MarkdownFlavor,
  MarkdownSegment,
} from "./types";

const VIEW_TYPES = new Set<MarkdownBlock["type"]>([
  "Table",
  "CodeBlock",
  "LatexMathDisplay",
]);

function isViewBlock(block: MarkdownBlock, flavor: MarkdownFlavor): boolean {
  if (flavor !== "github") return false;
  if (block.type === "CodeBlock") return block.fenceChar !== undefined;
  return VIEW_TYPES.has(block.type);
}

export function segmentDocument(
  source: string,
  tree: DocumentNode,
  flavor: MarkdownFlavor,
): MarkdownSegment[] {
  if (flavor === "commonmark") {
    return [
      {
        kind: "text",
        source,
        range: tree.range,
        engine: "enriched-markdown",
        nodes: tree.children,
      },
    ];
  }

  const segments: MarkdownSegment[] = [];
  let buffer: MarkdownBlock[] = [];

  const flushText = () => {
    if (buffer.length === 0) return;
    const start = buffer[0].range.start;
    const end = buffer[buffer.length - 1].range.end;
    segments.push({
      kind: "text",
      source: source.slice(start, end),
      range: { start, end },
      engine: "enriched-markdown",
      nodes: buffer,
    });
    buffer = [];
  };

  for (const block of tree.children) {
    if (isViewBlock(block, flavor)) {
      flushText();
      segments.push({
        kind: "view",
        source: source.slice(block.range.start, block.range.end),
        range: block.range,
        engine: "enriched-markdown",
        nodes: [block],
      });
      continue;
    }
    buffer.push(block);
  }
  flushText();
  return segments;
}
