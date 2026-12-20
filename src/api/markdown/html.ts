import { range } from "./source";
import type { MarkdownInline, MarkdownRange, TextNode } from "./types";

type HtmlTag = {
  name: string;
  closing: boolean;
  selfClosing: boolean;
};

const VOID = new Set(["br", "wbr", "hr", "img", "input", "meta", "link"]);
const COMMENT = /^<!--[\s\S]*-->$/;
const CLOSE = /^<\/([A-Za-z][\w:-]*)\s*>$/;
const OPEN = /^<([A-Za-z][\w:-]*)(?:\s+[^>]*)?\s*(\/?)\s*>$/;
const COMPLETE =
  /^<([A-Za-z][\w:-]*)(?:\s+[^>]*)?\s*>\s*[\s\S]*?<\/\1\s*>$/;

export function isHtmlComment(value: string): boolean {
  return COMMENT.test(value.trim());
}

function isHtmlText(node: MarkdownInline): node is TextNode {
  return node.type === "Text" && node.textKind === "html";
}

/**
 * Pair inline HTML tags that remark emits as raw `html` nodes and keep them
 * as a single code span. Tags are never interpreted.
 */
export function foldInlineHtml(
  nodes: readonly MarkdownInline[],
  source: string,
): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  let i = 0;

  while (i < nodes.length) {
    const node = nodes[i];
    if (isHtmlText(node)) {
      i = foldHtmlNode(nodes, i, out, source);
      continue;
    }

    if (hasInlineChildren(node)) {
      out.push({ ...node, children: foldInlineHtml(node.children, source) } as MarkdownInline);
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
  source: string,
): number {
  const node = nodes[index];
  if (!isHtmlText(node)) return index + 1;

  if (isHtmlComment(node.content) || COMMENT.test(node.content.trim())) {
    return index + 1;
  }

  if (COMPLETE.test(node.content.trim())) {
    out.push(asCode(sliceSource(source, node.range, node.content), node.range));
    return index + 1;
  }

  const tag = parseHtmlTag(node.content);
  if (!tag) {
    out.push(asCode(node.content, node.range));
    return index + 1;
  }

  if (!tag.closing && (tag.selfClosing || VOID.has(tag.name))) {
    out.push(asCode(node.content, node.range));
    return index + 1;
  }

  if (tag.closing) {
    out.push(asCode(node.content, node.range));
    return index + 1;
  }

  const close = findClose(nodes, index + 1, tag.name);
  if (close == null) {
    out.push(asCode(node.content, node.range));
    return index + 1;
  }

  const span = range(node.range.start, nodes[close].range.end);
  out.push(asCode(sliceSource(source, span, pairedFallback(nodes, index, close)), span));
  return close + 1;
}

function findClose(
  nodes: readonly MarkdownInline[],
  from: number,
  name: string,
): number | undefined {
  let depth = 1;
  for (let i = from; i < nodes.length; i++) {
    const node = nodes[i];
    if (!isHtmlText(node)) continue;
    const tag = parseHtmlTag(node.content);
    if (!tag || tag.name !== name) continue;
    if (tag.closing) {
      depth -= 1;
      if (depth === 0) return i;
    } else if (!tag.selfClosing && !VOID.has(tag.name)) {
      depth += 1;
    }
  }
  return undefined;
}

function parseHtmlTag(value: string): HtmlTag | undefined {
  const trimmed = value.trim();
  if (COMMENT.test(trimmed)) return undefined;
  const close = trimmed.match(CLOSE);
  if (close) {
    return { name: close[1].toLowerCase(), closing: true, selfClosing: false };
  }
  const open = trimmed.match(OPEN);
  if (!open) return undefined;
  return {
    name: open[1].toLowerCase(),
    closing: false,
    selfClosing: open[2] === "/",
  };
}

function pairedFallback(
  nodes: readonly MarkdownInline[],
  start: number,
  close: number,
): string {
  return nodes
    .slice(start, close + 1)
    .map((node) => {
      if (node.type === "Text" || node.type === "Code") return node.content;
      if (node.type === "SoftBreak") return " ";
      if (node.type === "LineBreak") return "\n";
      return "";
    })
    .join("");
}

function sliceSource(source: string, r: MarkdownRange, fallback: string): string {
  if (r.start < 0 || r.end < r.start || r.end > source.length) return fallback;
  const sliced = source.slice(r.start, r.end);
  return sliced.length > 0 ? sliced : fallback;
}

function asCode(content: string, r: MarkdownRange): MarkdownInline {
  return { type: "Code", content, range: r };
}

function hasInlineChildren(
  node: MarkdownInline,
): node is MarkdownInline & { children: MarkdownInline[] } {
  return "children" in node && Array.isArray(node.children);
}
