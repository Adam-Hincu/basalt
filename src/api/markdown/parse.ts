import type { Root } from "mdast";
import remarkBreaks from "remark-breaks";
import remarkFrontmatter from "remark-frontmatter";
import remarkParse from "remark-parse";
import { unified, type Processor } from "unified";
import { remarkMarks } from "./extras";
import { fromMdast } from "./from-mdast";
import { remarkGfm } from "./gfm";
import { resolveMarkdownOptions } from "./options";
import { normalizeMarkdown } from "./source";
import type {
  MarkdownDocument,
  MarkdownFlavor,
  MarkdownParseOptions,
  ResolvedMarkdownFlags,
} from "./types";

/**
 * Parse markdown with remark / micromark (CommonMark, 100% spec) plus
 * optional GFM (tables, tasks, strikethrough, autolinks).
 *
 * Math / LaTeX is never enabled. Unknown or unsafe constructs become
 * code blocks so the renderer can show source instead of dropping it.
 */
export function parse(source: unknown, options: MarkdownParseOptions = {}): MarkdownDocument {
  const normalized = normalizeMarkdown(source);
  const { flavor, flags } = resolveMarkdownOptions(options);
  const mdast = interpret(normalized, flavor, flags);
  const tree = fromMdast(mdast, normalized);
  return {
    source: normalized,
    flavor,
    flags,
    tree,
    engine: "remark",
  };
}

function interpret(
  source: string,
  flavor: MarkdownFlavor,
  flags: ResolvedMarkdownFlags,
): Root {
  const processor = processorFor(flavor, flags);
  return processor.runSync(processor.parse(source)) as Root;
}

const processors = new Map<string, Processor<Root, Root, Root>>();

/** Setting one up costs more than parsing a short message, so they are kept. */
function processorFor(flavor: MarkdownFlavor, flags: ResolvedMarkdownFlags) {
  const key = JSON.stringify([flavor, flags]);
  const existing = processors.get(key);
  if (existing) return existing;
  const created = createProcessor(flavor, flags);
  processors.set(key, created);
  return created;
}

function createProcessor(flavor: MarkdownFlavor, flags: ResolvedMarkdownFlags) {
  const processor = unified().use(remarkParse);
  if (flavor === "github") {
    processor.use(remarkGfm);
  }
  processor.use(remarkFrontmatter, ["yaml", "toml"]);
  if (flags.hardSoftBreaks) {
    processor.use(remarkBreaks);
  }
  processor.use(remarkMarks, flags);
  return processor.freeze() as unknown as Processor<Root, Root, Root>;
}
