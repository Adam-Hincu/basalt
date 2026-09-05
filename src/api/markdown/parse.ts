import type { Root } from "mdast";
import remarkBreaks from "remark-breaks";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { eventsFromTree } from "./events";
import { remarkMarks } from "./extras";
import { fromMdast } from "./from-mdast";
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
 * optional GFM (tables, tasks, strikethrough, autolinks, footnotes).
 *
 * Math / LaTeX is never enabled. Unknown or unsafe constructs become
 * `Fallback` nodes so the renderer can show source instead of dropping it.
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
    events: eventsFromTree(tree),
    engine: "remark",
  };
}

function interpret(
  source: string,
  flavor: MarkdownFlavor,
  flags: ResolvedMarkdownFlags,
): Root {
  const processor = unified().use(remarkParse);
  if (flavor === "github") {
    processor.use(remarkGfm, { singleTilde: true });
  }
  processor.use(remarkFrontmatter, ["yaml", "toml"]);
  if (flags.hardSoftBreaks) {
    processor.use(remarkBreaks);
  }
  processor.use(remarkMarks, flags);
  return processor.runSync(processor.parse(source)) as Root;
}
