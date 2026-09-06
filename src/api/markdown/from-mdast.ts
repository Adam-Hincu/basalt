import { toString } from "mdast-util-to-string";
import { foldInlineHtml, isHtmlComment } from "./html";
import { range } from "./source";
import type {
    CodeBlockNode,
    DocumentNode,
    FallbackNode,
    FootnoteDefinitionNode,
    HeadingNode,
    ImageNode,
    LinkNode,
    ListItemNode,
    MarkdownAlign,
    MarkdownBlock,
    MarkdownFallbackKind,
    MarkdownInline,
    MarkdownRange,
    OrderedListNode,
    TableNode,
    UnorderedListNode,
} from "./types";

type MdNode = {
  type: string;
  value?: string;
  url?: string;
  title?: string | null;
  alt?: string | null;
  identifier?: string;
  label?: string | null;
  lang?: string | null;
  depth?: number;
  ordered?: boolean | null;
  start?: number | null;
  spread?: boolean | null;
  checked?: boolean | null;
  align?: Array<"left" | "right" | "center" | null> | null;
  position?: { start?: { offset?: number }; end?: { offset?: number } };
  children?: MdNode[];
};

const COMPLEX_LANG = new Set([
  "mermaid",
  "plantuml",
  "graphviz",
  "dot",
  "latex",
  "tex",
  "math",
  "katex",
  "tikz",
]);

type LinkDef = { url: string; title?: string };

type Ctx = {
  source: string;
  defs: Map<string, LinkDef>;
  footnoteOrder: string[];
  footnoteIndex: Map<string, number>;
};

export function fromMdast(root: MdNode, source: string): DocumentNode {
  const defs = new Map<string, LinkDef>();
  for (const child of root.children ?? []) {
    if (child.type === "definition" && child.identifier) {
      const key = child.identifier.toLowerCase();
      if (!defs.has(key) && child.url) {
        defs.set(key, {
          url: child.url,
          title: child.title ?? undefined,
        });
      }
    }
  }

  const ctx: Ctx = {
    source,
    defs,
    footnoteOrder: [],
    footnoteIndex: new Map(),
  };

  collectFootnoteOrder(root, ctx);

  const blocks: MarkdownBlock[] = [];
  for (const child of root.children ?? []) {
    if (child.type === "definition" || child.type === "footnoteDefinition") {
      continue;
    }
    const mapped = mapBlock(child, ctx, range(0, source.length));
    if (mapped) blocks.push(mapped);
  }

  for (const child of root.children ?? []) {
    if (child.type !== "footnoteDefinition" || !child.identifier) continue;
    blocks.push(mapFootnoteDefinition(child, ctx));
  }

  indexTasks(blocks);
  return {
    type: "Document",
    range: range(0, source.length),
    children: blocks,
  };
}

function collectFootnoteOrder(node: MdNode, ctx: Ctx) {
  if (node.type === "footnoteReference" && node.identifier) {
    const id = node.identifier.toLowerCase();
    if (!ctx.footnoteIndex.has(id)) {
      ctx.footnoteIndex.set(id, ctx.footnoteOrder.length + 1);
      ctx.footnoteOrder.push(id);
    }
  }
  for (const child of node.children ?? []) collectFootnoteOrder(child, ctx);
}

function mapBlock(
  node: MdNode,
  ctx: Ctx,
  fallbackRange: MarkdownRange,
): MarkdownBlock | undefined {
  const r = nodeRange(node, fallbackRange);

  switch (node.type) {
    case "paragraph": {
      const children = mapInlines(node.children ?? [], ctx, r);
      markInlineImages(children);
      return { type: "Paragraph", range: r, children };
    }
    case "heading": {
      const depth = clampHeading(node.depth);
      return {
        type: "Heading",
        level: depth,
        range: r,
        children: mapInlines(node.children ?? [], ctx, r),
      };
    }
    case "thematicBreak":
      return { type: "ThematicBreak", range: r };
    case "blockquote":
      return {
        type: "Blockquote",
        range: r,
        children: mapBlocks(node.children ?? [], ctx, r),
      };
    case "list":
      return mapList(node, ctx, r);
    case "code":
      return mapCode(node, r);
    case "table":
      return mapTable(node, ctx, r);
    case "html":
      if (isHtmlComment(node.value ?? "")) return undefined;
      return fallback("html", node.value ?? "", r);
    case "yaml":
    case "toml":
      return fallback("frontmatter", node.value ?? "", r, node.type);
    default:
      if (!node.type) return undefined;
      return fallback("unknown", stringify(node), r, node.type);
  }
}

function mapBlocks(nodes: MdNode[], ctx: Ctx, fallbackRange: MarkdownRange): MarkdownBlock[] {
  const out: MarkdownBlock[] = [];
  for (const node of nodes) {
    if (node.type === "definition" || node.type === "footnoteDefinition") continue;
    const mapped = mapBlock(node, ctx, fallbackRange);
    if (mapped) out.push(mapped);
  }
  return out;
}

function mapList(
  node: MdNode,
  ctx: Ctx,
  r: MarkdownRange,
): OrderedListNode | UnorderedListNode {
  const tight = node.spread !== true;
  const items: ListItemNode[] = (node.children ?? []).map((child) => ({
    type: "ListItem",
    range: nodeRange(child, r),
    children: mapBlocks(child.children ?? [], ctx, nodeRange(child, r)),
    task:
      child.checked === true || child.checked === false
        ? { checked: child.checked, index: 0 }
        : undefined,
  }));

  if (node.ordered) {
    return {
      type: "OrderedList",
      tight,
      start: node.start && node.start > 0 ? node.start : 1,
      delimiter: ".",
      children: items,
      range: r,
    };
  }
  return {
    type: "UnorderedList",
    tight,
    mark: "-",
    children: items,
    range: r,
  };
}

function mapCode(node: MdNode, r: MarkdownRange): CodeBlockNode | FallbackNode {
  const language = node.lang?.trim() || undefined;
  const content = node.value ?? "";
  if (language && COMPLEX_LANG.has(language.toLowerCase())) {
    const kind: MarkdownFallbackKind =
      language.toLowerCase() === "latex" ||
      language.toLowerCase() === "tex" ||
      language.toLowerCase() === "math" ||
      language.toLowerCase() === "katex"
        ? "math"
        : "diagram";
    return fallback(kind, content, r, language);
  }
  return {
    type: "CodeBlock",
    content,
    language,
    fenceChar: "`",
    range: r,
  };
}

function mapTable(node: MdNode, ctx: Ctx, r: MarkdownRange): TableNode {
  const aligns = (node.align ?? []).map(toAlign);
  const rows = node.children ?? [];
  const [head, ...body] = rows;
  const colCount = Math.max(
    aligns.length,
    ...(rows.map((row) => row.children?.length ?? 0)),
  );
  while (aligns.length < colCount) aligns.push("default");

  const mapRow = (row: MdNode | undefined, header: boolean) => {
    const cells = row?.children ?? [];
    const rowRange = row ? nodeRange(row, r) : r;
    return {
      type: "TableRow" as const,
      range: rowRange,
      children: Array.from({ length: colCount }, (_, index) => {
        const cell = cells[index];
        const cellRange = cell ? nodeRange(cell, rowRange) : rowRange;
        return {
          type: (header ? "TableHeaderCell" : "TableCell") as
            | "TableHeaderCell"
            | "TableCell",
          align: aligns[index],
          children: mapInlines(cell?.children ?? [], ctx, cellRange),
          range: cellRange,
        };
      }),
    };
  };

  const headRow = mapRow(head, true);
  const bodyRows = body.map((row) => mapRow(row, false));

  return {
    type: "Table",
    colCount,
    headRowCount: head ? 1 : 0,
    bodyRowCount: bodyRows.length,
    range: r,
    children: [
      ...(head
        ? [{ type: "TableHead" as const, children: [headRow], range: headRow.range }]
        : []),
      ...(bodyRows.length > 0
        ? [
            {
              type: "TableBody" as const,
              children: bodyRows,
              range: range(bodyRows[0].range.start, bodyRows[bodyRows.length - 1].range.end),
            },
          ]
        : []),
    ],
  };
}

function mapFootnoteDefinition(node: MdNode, ctx: Ctx): FootnoteDefinitionNode {
  const identifier = (node.identifier ?? "").toLowerCase();
  let index = ctx.footnoteIndex.get(identifier);
  if (index == null) {
    index = ctx.footnoteOrder.length + 1;
    ctx.footnoteIndex.set(identifier, index);
    ctx.footnoteOrder.push(identifier);
  }
  const r = nodeRange(node, range(0, ctx.source.length));
  return {
    type: "FootnoteDefinition",
    identifier,
    label: node.label ?? identifier,
    index,
    children: mapBlocks(node.children ?? [], ctx, r),
    range: r,
  };
}

function mapInlines(nodes: MdNode[], ctx: Ctx, fallbackRange: MarkdownRange): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  for (const node of nodes) {
    out.push(...mapInline(node, ctx, fallbackRange));
  }
  return mergeText(foldInlineHtml(out));
}

function mapInline(node: MdNode, ctx: Ctx, fallbackRange: MarkdownRange): MarkdownInline[] {
  const r = nodeRange(node, fallbackRange);

  switch (node.type) {
    case "text":
      return splitTextBreaks(node.value ?? "", r);
    case "break":
      return [{ type: "LineBreak", range: r }];
    case "inlineCode":
      return [{ type: "Code", content: node.value ?? "", range: r }];
    case "strong":
      return [{ type: "Strong", children: mapInlines(node.children ?? [], ctx, r), range: r }];
    case "emphasis":
      return [{ type: "Emphasis", children: mapInlines(node.children ?? [], ctx, r), range: r }];
    case "delete":
      return [
        { type: "Strikethrough", children: mapInlines(node.children ?? [], ctx, r), range: r },
      ];
    case "highlight":
      return [
        { type: "Highlight", children: mapInlines(node.children ?? [], ctx, r), range: r },
      ];
    case "spoiler":
      return [{ type: "Spoiler", children: mapInlines(node.children ?? [], ctx, r), range: r }];
    case "link":
      return [mapLink(node, ctx, r, node.url ?? "")];
    case "linkReference": {
      const def = node.identifier ? ctx.defs.get(node.identifier.toLowerCase()) : undefined;
      if (!def) {
        const label = node.label ?? node.identifier ?? "";
        return [{ type: "Text", content: `[${label}]`, textKind: "normal", range: r }];
      }
      return [mapLink(node, ctx, r, def.url, def.title)];
    }
    case "image":
      return [mapImage(node, r, node.url ?? "")];
    case "imageReference": {
      const def = node.identifier ? ctx.defs.get(node.identifier.toLowerCase()) : undefined;
      if (!def) {
        const alt = node.alt ?? node.label ?? "";
        return [{ type: "Text", content: alt || "[image]", textKind: "normal", range: r }];
      }
      return [mapImage(node, r, def.url, def.title)];
    }
    case "footnoteReference": {
      const identifier = (node.identifier ?? "").toLowerCase();
      const index = ctx.footnoteIndex.get(identifier) ?? 0;
      return [
        {
          type: "FootnoteReference",
          identifier,
          label: node.label ?? identifier,
          index,
          range: r,
        },
      ];
    }
    case "html":
      if (isHtmlComment(node.value ?? "")) return [];
      return [fallback("html", node.value ?? "", r)];
    default:
      if (node.children) return mapInlines(node.children, ctx, r);
      if (node.value) {
        return [{ type: "Text", content: node.value, textKind: "normal", range: r }];
      }
      return [fallback("unknown", stringify(node), r, node.type)];
  }
}

function mapLink(
  node: MdNode,
  ctx: Ctx,
  r: MarkdownRange,
  url: string,
  title = node.title,
): LinkNode {
  return {
    type: "Link",
    url,
    title: title ?? undefined,
    autolink: node.children?.length === 1 && node.children[0]?.type === "text"
      ? node.children[0].value === url ||
        node.children[0].value === url.replace(/^mailto:/, "") ||
        `http://${node.children[0].value}` === url
      : false,
    children: mapInlines(node.children ?? [], ctx, r),
    range: r,
  };
}

function mapImage(
  node: MdNode,
  r: MarkdownRange,
  url: string,
  title = node.title,
): ImageNode {
  const alt = node.alt ?? "";
  return {
    type: "Image",
    url,
    title: title ?? undefined,
    alt,
    isInline: true,
    children: alt
      ? [{ type: "Text", content: alt, textKind: "normal", range: r }]
      : [],
    range: r,
  };
}

function splitTextBreaks(value: string, r: MarkdownRange): MarkdownInline[] {
  if (!value.includes("\n")) {
    return value.length === 0
      ? []
      : [{ type: "Text", content: value, textKind: "normal", range: r }];
  }
  const parts = value.split("\n");
  const out: MarkdownInline[] = [];
  let offset = r.start;
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].length > 0) {
      out.push({
        type: "Text",
        content: parts[i],
        textKind: "normal",
        range: range(offset, offset + parts[i].length),
      });
      offset += parts[i].length;
    }
    if (i < parts.length - 1) {
      out.push({ type: "SoftBreak", range: range(offset, offset + 1) });
      offset += 1;
    }
  }
  return out;
}

function markInlineImages(nodes: MarkdownInline[]) {
  const onlyImages = nodes.length > 0 && nodes.every((node) => node.type === "Image");
  for (const node of nodes) {
    if (node.type === "Image") node.isInline = !onlyImages;
  }
}

function fallback(
  kind: MarkdownFallbackKind,
  content: string,
  r: MarkdownRange,
  language?: string,
): FallbackNode {
  return { type: "Fallback", kind, content, language, range: r };
}

function nodeRange(node: MdNode, fallbackRange: MarkdownRange): MarkdownRange {
  const start = node.position?.start?.offset;
  const end = node.position?.end?.offset;
  if (start == null || end == null) return fallbackRange;
  return range(start, end);
}

function clampHeading(depth: number | undefined): HeadingNode["level"] {
  if (depth == null || depth < 1) return 1;
  if (depth > 6) return 6;
  return depth as HeadingNode["level"];
}

function toAlign(value: "left" | "right" | "center" | null | undefined): MarkdownAlign {
  if (value === "left" || value === "right" || value === "center") return value;
  return "default";
}

function stringify(node: MdNode): string {
  try {
    return toString(node as never);
  } catch {
    return node.value ?? "";
  }
}

function mergeText(nodes: MarkdownInline[]): MarkdownInline[] {
  const out: MarkdownInline[] = [];
  for (const node of nodes) {
    const last = out[out.length - 1];
    if (
      last?.type === "Text" &&
      node.type === "Text" &&
      last.textKind === node.textKind &&
      last.range.end === node.range.start
    ) {
      last.content += node.content;
      last.range.end = node.range.end;
    } else {
      out.push(node);
    }
  }
  return out;
}

function indexTasks(blocks: MarkdownBlock[], counter = { value: 0 }) {
  for (const block of blocks) {
    if (block.type === "UnorderedList" || block.type === "OrderedList") {
      for (const item of block.children) {
        if (item.task) item.task.index = counter.value++;
        indexTasks(item.children, counter);
      }
    } else if (block.type === "Blockquote" || block.type === "FootnoteDefinition") {
      indexTasks(block.children, counter);
    }
  }
}
