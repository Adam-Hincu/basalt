import { parseBlocks } from "./blocks";
import { eventsFromTree } from "./events";
import { resolveMarkdownOptions } from "./options";
import { segmentDocument } from "./segment";
import { normalizeMarkdown, range } from "./source";
import type { DocumentNode, MarkdownDocument, MarkdownParseOptions } from "./types";

/**
 * Parse a markdown string into events, a typed tree, and render segments.
 *
 * Native `EnrichedMarkdownText` still parses with MD4C when it renders.
 * This JS parse is the planning API: inspect structure, split github-flavor
 * text vs view segments, and keep flavor/flags identical to the native view.
 */
export function parse(source: unknown, options: MarkdownParseOptions = {}): MarkdownDocument {
  const normalized = normalizeMarkdown(source);
  const { flavor, flags } = resolveMarkdownOptions(options);
  const { blocks } = parseBlocks(normalized, flags, flavor === "github");
  const tree: DocumentNode = {
    type: "Document",
    range: range(0, normalized.length),
    children: blocks,
  };
  return {
    source: normalized,
    flavor,
    flags,
    tree,
    events: eventsFromTree(tree),
    segments: segmentDocument(normalized, tree, flavor),
  };
}
