import type { Token } from "markdown-it";
import { markdownEngine } from "./engine";
import type {
  HeadingDepth,
  MdBlock,
  MdInline,
  MdList,
  MdListItem,
  MdRoot,
  MdTableAlign,
  MdTableCell,
  MdTableRow,
} from "../ast";

type Nested = {
  type: string;
  token: Token;
  children: Nested[];
};

const taskMarkup = /^\[([ xX])\](?:[ \t]+|(?=$))/;

export function parseMarkdown(source: string): MdRoot {
  const tokens = markdownEngine.parse(source, {});
  return {
    type: "root",
    children: blocksFrom(nest(tokens)),
  };
}

function nest(tokens: Token[]): Nested[] {
  const root: Nested[] = [];
  const stack: Nested[][] = [root];

  for (const token of tokens) {
    if (token.nesting === 1) {
      const node: Nested = { type: token.type, token, children: [] };
      stack[stack.length - 1]?.push(node);
      stack.push(node.children);
      continue;
    }

    if (token.nesting === -1) {
      if (stack.length > 1) {
        stack.pop();
      }
      continue;
    }

    stack[stack.length - 1]?.push({
      type: token.type,
      token,
      children: token.children ? nest(token.children) : [],
    });
  }

  return root;
}

function blocksFrom(nodes: readonly Nested[]): MdBlock[] {
  const blocks: MdBlock[] = [];

  for (const node of nodes) {
    const mapped = mapBlock(node);
    if (mapped == null) {
      continue;
    }

    if (Array.isArray(mapped)) {
      blocks.push(...mapped);
    } else {
      blocks.push(mapped);
    }
  }

  return blocks;
}

function mapBlock(node: Nested): MdBlock | MdBlock[] | null {
  switch (node.type) {
    case "heading_open":
      return {
        type: "heading",
        depth: headingDepth(node.token.tag),
        children: inlinesFrom(node),
      };
    case "paragraph_open":
    case "inline":
      return { type: "paragraph", children: inlinesFrom(node) };
    case "blockquote_open":
      return { type: "blockquote", children: blocksFrom(node.children) };
    case "bullet_list_open":
    case "ordered_list_open":
      return mapList(node);
    case "fence":
    case "code_block":
      return mapCode(node.token);
    case "hr":
      return { type: "thematicBreak" };
    case "table_open":
      return mapTable(node);
    case "footnote_block_open":
      return blocksFrom(node.children);
    case "footnote_open":
      return {
        type: "footnoteDefinition",
        identifier: footnoteIdentifier(node.token.meta),
        index: footnoteIndex(node.token.meta),
        children: blocksFrom(node.children),
      };
    case "html_block":
    case "footnote_anchor":
      return null;
    default:
      if (node.children.length > 0) {
        return blocksFrom(node.children);
      }
      return null;
  }
}

function mapList(node: Nested): MdList {
  const startAttr = node.token.attrGet("start");
  const start =
    typeof startAttr === "number"
      ? startAttr
      : startAttr != null
        ? Number(startAttr)
        : null;
  const children = node.children
    .filter((child) => child.type === "list_item_open")
    .map(mapListItem);

  return {
    type: "list",
    ordered: node.type === "ordered_list_open",
    start: Number.isFinite(start) ? start : null,
    spread: children.some((item) => item.children.length > 1),
    children,
  };
}

function mapListItem(node: Nested): MdListItem {
  return applyTaskCheckbox({
    type: "listItem",
    children: blocksFrom(node.children),
  });
}

function applyTaskCheckbox(item: MdListItem): MdListItem {
  const first = item.children[0];
  if (first?.type !== "paragraph") {
    return item;
  }

  const lead = first.children[0];
  if (lead?.type !== "text") {
    return item;
  }

  const match = taskMarkup.exec(lead.value);
  if (!match) {
    return item;
  }

  const rest = lead.value.slice(match[0].length);
  const nextInlines: MdInline[] =
    rest.length > 0
      ? [{ type: "text", value: rest }, ...first.children.slice(1)]
      : first.children.slice(1);
  const nextChildren: MdBlock[] =
    nextInlines.length > 0
      ? [{ type: "paragraph", children: nextInlines }, ...item.children.slice(1)]
      : item.children.slice(1);

  return {
    ...item,
    checked: match[1] !== " ",
    children: nextChildren,
  };
}

function mapCode(token: Token): MdBlock {
  const { lang, meta } = fenceInfo(token.info);
  return {
    type: "code",
    lang,
    meta,
    value: trimFenceNewline(token.content),
  };
}

function mapTable(node: Nested): MdBlock | null {
  const rows: MdTableRow[] = [];
  let align: (MdTableAlign | null)[] = [];

  for (const section of node.children) {
    if (section.type !== "thead_open" && section.type !== "tbody_open") {
      continue;
    }

    for (const row of section.children) {
      if (row.type !== "tr_open") {
        continue;
      }

      const cells: MdTableCell[] = [];
      const rowAlign: (MdTableAlign | null)[] = [];

      for (const cell of row.children) {
        if (cell.type !== "th_open" && cell.type !== "td_open") {
          continue;
        }

        cells.push({ type: "tableCell", children: inlinesFrom(cell) });
        rowAlign.push(cellAlign(cell.token));
      }

      if (align.length === 0) {
        align = rowAlign;
      }

      rows.push({ type: "tableRow", children: cells });
    }
  }

  if (rows.length === 0) {
    return null;
  }

  return { type: "table", align, children: rows };
}

function inlinesFrom(node: Nested): MdInline[] {
  if (node.type === "inline") {
    return mapInlines(node.children);
  }

  const inlines: MdInline[] = [];
  for (const child of node.children) {
    if (child.type === "inline") {
      inlines.push(...mapInlines(child.children));
    } else if (isInlineNode(child)) {
      const mapped = mapInline(child);
      if (Array.isArray(mapped)) {
        inlines.push(...mapped);
      } else if (mapped) {
        inlines.push(mapped);
      }
    }
  }

  return inlines;
}

function mapInlines(nodes: readonly Nested[]): MdInline[] {
  const inlines: MdInline[] = [];

  for (const node of nodes) {
    const mapped = mapInline(node);
    if (mapped == null) {
      continue;
    }

    if (Array.isArray(mapped)) {
      inlines.push(...mapped);
    } else {
      inlines.push(mapped);
    }
  }

  return inlines;
}

function mapInline(node: Nested): MdInline | MdInline[] | null {
  switch (node.type) {
    case "text":
      return { type: "text", value: node.token.content };
    case "strong_open":
      return { type: "strong", children: mapInlines(node.children) };
    case "em_open":
      return { type: "emphasis", children: mapInlines(node.children) };
    case "s_open":
      return { type: "delete", children: mapInlines(node.children) };
    case "code_inline":
      return { type: "inlineCode", value: node.token.content };
    case "link_open":
      return {
        type: "link",
        url: attrString(node.token, "href"),
        title: attrString(node.token, "title") || null,
        children: mapInlines(node.children),
      };
    case "image":
      return {
        type: "image",
        url: attrString(node.token, "src"),
        alt: imageAlt(node),
        title: attrString(node.token, "title") || null,
      };
    case "hardbreak":
      return { type: "break" };
    case "softbreak":
      return { type: "text", value: " " };
    case "footnote_ref":
      return {
        type: "footnoteReference",
        identifier: footnoteIdentifier(node.token.meta),
        index: footnoteIndex(node.token.meta),
      };
    case "html_inline":
    case "footnote_anchor":
      return null;
    default:
      if (node.children.length > 0) {
        return mapInlines(node.children);
      }
      if (node.token.content) {
        return { type: "text", value: node.token.content };
      }
      return null;
  }
}

function isInlineNode(node: Nested): boolean {
  return (
    node.type === "text" ||
    node.type === "strong_open" ||
    node.type === "em_open" ||
    node.type === "s_open" ||
    node.type === "code_inline" ||
    node.type === "link_open" ||
    node.type === "image" ||
    node.type === "hardbreak" ||
    node.type === "softbreak" ||
    node.type === "footnote_ref" ||
    node.type === "html_inline"
  );
}

function headingDepth(tag: string): HeadingDepth {
  const depth = Number(tag.slice(1));
  if (depth >= 1 && depth <= 6) {
    return depth as HeadingDepth;
  }

  return 1;
}

function fenceInfo(info: string): { lang: string | null; meta: string | null } {
  const trimmed = info.trim();
  if (!trimmed) {
    return { lang: null, meta: null };
  }

  const split = trimmed.search(/\s/);
  if (split === -1) {
    return { lang: trimmed, meta: null };
  }

  return {
    lang: trimmed.slice(0, split),
    meta: trimmed.slice(split).trim() || null,
  };
}

function trimFenceNewline(value: string): string {
  return value.endsWith("\n") ? value.slice(0, -1) : value;
}

function cellAlign(token: Token): MdTableAlign | null {
  const style = String(token.attrGet("style") ?? "");
  const align = String(token.attrGet("align") ?? "");
  const hint = `${style} ${align}`.toLowerCase();

  if (hint.includes("right")) {
    return "trailing";
  }
  if (hint.includes("center")) {
    return "center";
  }
  if (hint.includes("left")) {
    return "leading";
  }

  return null;
}

function footnoteIndex(meta: Record<string, unknown> | null): number {
  if (typeof meta?.id === "number") {
    return meta.id + 1;
  }

  return 1;
}

function footnoteIdentifier(meta: Record<string, unknown> | null): string {
  if (meta?.label != null && String(meta.label).length > 0) {
    return String(meta.label);
  }

  return String(footnoteIndex(meta));
}

function attrString(token: Token, name: string): string {
  const value = token.attrGet(name);
  return value == null ? "" : String(value);
}

function imageAlt(node: Nested): string | null {
  const fromAttr = attrString(node.token, "alt");
  if (fromAttr) {
    return fromAttr;
  }

  const fromChildren = mapInlines(node.children)
    .map((inline) => (inline.type === "text" ? inline.value : ""))
    .join("");
  return fromChildren || null;
}
