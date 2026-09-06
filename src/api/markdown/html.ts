import { range } from "./source";
import type { MarkdownInline, MarkdownRange } from "./types";

type HtmlTag = {
  name: string;
  closing: boolean;
  selfClosing: boolean;
  attrs: Record<string, string>;
};

type PhrasingKind =
  | "strong"
  | "emphasis"
  | "strike"
  | "highlight"
  | "code"
  | "link"
  | "break";

const PHRASE = new Map<string, PhrasingKind>([
  ["strong", "strong"],
  ["b", "strong"],
  ["em", "emphasis"],
  ["i", "emphasis"],
  ["del", "strike"],
  ["s", "strike"],
  ["strike", "strike"],
  ["mark", "highlight"],
  ["code", "code"],
  ["kbd", "code"],
  ["a", "link"],
  ["br", "break"],
]);

/** Tags with no Expo Text marker — keep the inner copy, drop the tags. */
const UNWRAP = new Set(["sub", "sup", "u", "ins"]);
const VOID = new Set(["br", "wbr"]);

const COMMENT = /^<!--[\s\S]*-->$/;
const CLOSE = /^<\/([A-Za-z][\w:-]*)\s*>$/;
const OPEN = /^<([A-Za-z][\w:-]*)((?:\s+[^>]*)?)\s*(\/?)\s*>$/;
const ATTR =
  /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export function isHtmlComment(value: string): boolean {
  return COMMENT.test(value.trim());
}

/**
 * Pair inline HTML tags that remark emits as raw `html` nodes.
 * Phrasing tags become real inlines; unknown tags stay Fallback.
 */
export function foldInlineHtml(nodes: readonly MarkdownInline[]): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];
    if (node.type === "Fallback" && node.kind === "html") {
      const consumed = foldHtmlNode(nodes, i, out);
      if (consumed != null) {
        i = consumed;
        continue;
      }
    }

    if (hasInlineChildren(node)) {
      out.push({ ...node, children: foldInlineHtml(node.children) });
    } else {
      out.push(node);
    }
    i += 1;
  }

  return out;
}

function foldHtmlNode(
  nodes: readonly MarkdownInline[],
  index: number,
  out: MarkdownInline[],
): number | undefined {
  const node = nodes[index];
  if (node.type !== "Fallback" || node.kind !== "html") return undefined;

  const complete = parseCompleteElement(node.content);
  if (complete) {
    const inner: MarkdownInline[] = complete.inner.length
      ? [
          {
            type: "Text",
            content: complete.inner,
            textKind: "normal",
            range: node.range,
          },
        ]
      : [];
    const mapped = mapPhrasing(complete, inner, node.range);
    if (mapped) out.push(mapped);
    else if (UNWRAP.has(complete.name)) out.push(...inner);
    else return undefined;
    return index + 1;
  }

  const tag = parseHtmlTag(node.content);
  if (tag === "comment") return index + 1;
  if (!tag) return undefined;

  if (!tag.closing && (tag.selfClosing || VOID.has(tag.name))) {
    const mapped = mapVoid(tag, node.range);
    if (mapped) out.push(mapped);
    else if (!PHRASE.has(tag.name) && !UNWRAP.has(tag.name)) out.push(node);
    return index + 1;
  }

  if (tag.closing) {
    if (PHRASE.has(tag.name) || UNWRAP.has(tag.name)) return index + 1;
    return undefined;
  }

  const close = findClose(nodes, index + 1, tag.name);
  if (close == null) {
    if (PHRASE.has(tag.name) || UNWRAP.has(tag.name)) return index + 1;
    return undefined;
  }

  const inner = foldInlineHtml(nodes.slice(index + 1, close));
  const span = range(node.range.start, nodes[close].range.end);
  const mapped = mapPhrasing(tag, inner, span);
  if (mapped) out.push(mapped);
  else if (UNWRAP.has(tag.name)) out.push(...inner);
  else {
    out.push(node, ...inner, nodes[close]);
  }
  return close + 1;
}

function mapPhrasing(
  tag: HtmlTag,
  children: MarkdownInline[],
  r: MarkdownRange,
): MarkdownInline | undefined {
  switch (PHRASE.get(tag.name)) {
    case "strong":
      return { type: "Strong", children, range: r };
    case "emphasis":
      return { type: "Emphasis", children, range: r };
    case "strike":
      return { type: "Strikethrough", children, range: r };
    case "highlight":
      return { type: "Highlight", children, range: r };
    case "code":
      return { type: "Code", content: textOf(children), range: r };
    case "link": {
      const url = tag.attrs.href;
      if (!url) return undefined;
      return {
        type: "Link",
        url,
        title: tag.attrs.title,
        children,
        range: r,
      };
    }
    case "break":
      return { type: "LineBreak", range: r };
    default:
      return undefined;
  }
}

function mapVoid(tag: HtmlTag, r: MarkdownRange): MarkdownInline | undefined {
  if (tag.name === "br" || tag.name === "wbr") {
    return { type: "LineBreak", range: r };
  }
  return undefined;
}

function findClose(
  nodes: readonly MarkdownInline[],
  from: number,
  name: string,
): number | undefined {
  let depth = 1;
  for (let i = from; i < nodes.length; i++) {
    const node = nodes[i];
    if (node.type !== "Fallback" || node.kind !== "html") continue;
    const tag = parseHtmlTag(node.content);
    if (!tag || tag === "comment" || tag.name !== name) continue;
    if (tag.closing) {
      depth -= 1;
      if (depth === 0) return i;
    } else if (!tag.selfClosing && !VOID.has(tag.name)) {
      depth += 1;
    }
  }
  return undefined;
}

const COMPLETE =
  /^<([A-Za-z][\w:-]*)((?:\s+[^>]*)?)\s*>\s*([\s\S]*?)\s*<\/\1\s*>$/;

function parseCompleteElement(
  value: string,
): (HtmlTag & { inner: string }) | undefined {
  const match = value.trim().match(COMPLETE);
  if (!match) return undefined;
  return {
    name: match[1].toLowerCase(),
    closing: false,
    selfClosing: false,
    attrs: parseAttrs(match[2] ?? ""),
    inner: match[3],
  };
}

function parseHtmlTag(value: string): HtmlTag | "comment" | undefined {
  const trimmed = value.trim();
  if (COMMENT.test(trimmed)) return "comment";
  const close = trimmed.match(CLOSE);
  if (close) {
    return {
      name: close[1].toLowerCase(),
      closing: true,
      selfClosing: false,
      attrs: {},
    };
  }
  const open = trimmed.match(OPEN);
  if (!open) return undefined;
  return {
    name: open[1].toLowerCase(),
    closing: false,
    selfClosing: open[3] === "/",
    attrs: parseAttrs(open[2] ?? ""),
  };
}

function parseAttrs(raw: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  ATTR.lastIndex = 0;
  let match: RegExpExecArray | null = ATTR.exec(raw);
  while (match) {
    attrs[match[1].toLowerCase()] = match[2] ?? match[3] ?? match[4] ?? "";
    match = ATTR.exec(raw);
  }
  return attrs;
}

function textOf(nodes: readonly MarkdownInline[]): string {
  return nodes
    .map((node) => {
      if (node.type === "Text" || node.type === "Code") return node.content;
      if (node.type === "Fallback") return node.content;
      if (hasInlineChildren(node)) return textOf(node.children);
      if (node.type === "SoftBreak") return " ";
      if (node.type === "LineBreak") return "\n";
      return "";
    })
    .join("");
}

function hasInlineChildren(
  node: MarkdownInline,
): node is MarkdownInline & { children: MarkdownInline[] } {
  return "children" in node && Array.isArray(node.children);
}
