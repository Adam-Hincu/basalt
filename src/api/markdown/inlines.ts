import type {
  ImageNode,
  LinkNode,
  MarkdownInline,
  ResolvedMarkdownFlags,
} from "./types";
import {
  unescapeMarkdown,
  type LinkRefDef,
  range,
} from "./source";

export type InlineContext = {
  flags: ResolvedMarkdownFlags;
  github: boolean;
  refs: Map<string, LinkRefDef>;
};

type DelimChar = "*" | "_";

type Item =
  | { kind: "text"; value: string; start: number; end: number; textKind?: "normal" | "entity" | "html" }
  | { kind: "node"; node: MarkdownInline }
  | {
      kind: "delim";
      char: DelimChar;
      n: number;
      canOpen: boolean;
      canClose: boolean;
      start: number;
      end: number;
    };

const punctuation = /[\p{P}\p{S}]/u;
const whitespace = /[\s\u00a0]/;

function isPunct(ch: string | undefined): boolean {
  return ch !== undefined && punctuation.test(ch);
}

function isSpace(ch: string | undefined): boolean {
  return ch === undefined || whitespace.test(ch);
}

function flanking(before: string | undefined, after: string | undefined): {
  left: boolean;
  right: boolean;
} {
  const afterSpace = isSpace(after);
  const beforeSpace = isSpace(before);
  const afterPunct = isPunct(after);
  const beforePunct = isPunct(before);
  const left = !afterSpace && (!afterPunct || beforeSpace || beforePunct);
  const right = !beforeSpace && (!beforePunct || afterSpace || afterPunct);
  return { left, right };
}

function peek(text: string, i: number): string {
  return text[i] ?? "";
}

function countRun(text: string, i: number, ch: string): number {
  let n = 0;
  while (text[i + n] === ch) n += 1;
  return n;
}

function decodeEntity(raw: string): string | undefined {
  if (raw.startsWith("#x") || raw.startsWith("#X")) {
    const value = Number.parseInt(raw.slice(2), 16);
    return Number.isFinite(value) ? fromCodePoint(value) : undefined;
  }
  if (raw.startsWith("#")) {
    const value = Number.parseInt(raw.slice(1), 10);
    return Number.isFinite(value) ? fromCodePoint(value) : undefined;
  }
  return namedEntities[raw];
}

function fromCodePoint(value: number): string {
  if (value === 0 || value > 0x10ffff || (value >= 0xd800 && value <= 0xdfff)) {
    return "\uFFFD";
  }
  return String.fromCodePoint(value);
}

const namedEntities: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: "\u00a0",
  ndash: "\u2013",
  mdash: "\u2014",
  hellip: "\u2026",
  lsquo: "\u2018",
  rsquo: "\u2019",
  ldquo: "\u201c",
  rdquo: "\u201d",
};

function pushText(items: Item[], value: string, start: number, end: number, textKind: "normal" | "entity" | "html" = "normal") {
  if (value.length === 0) return;
  const last = items[items.length - 1];
  if (last?.kind === "text" && last.textKind === textKind && last.end === start) {
    last.value += value;
    last.end = end;
    return;
  }
  items.push({ kind: "text", value, start, end, textKind });
}

function scanDestination(text: string, i: number): { url: string; next: number } | undefined {
  if (text[i] === "<") {
    let j = i + 1;
    while (j < text.length && text[j] !== ">" && text[j] !== "\n") {
      if (text[j] === "<") return undefined;
      if (text[j] === "\\") j += 1;
      j += 1;
    }
    if (text[j] !== ">") return undefined;
    return { url: unescapeMarkdown(text.slice(i + 1, j)), next: j + 1 };
  }

  let j = i;
  let depth = 0;
  while (j < text.length) {
    const ch = text[j];
    if (ch === " " || ch === "\t" || ch === "\n") break;
    if (ch === "(") depth += 1;
    else if (ch === ")") {
      if (depth === 0) break;
      depth -= 1;
    } else if (ch === "\\") {
      j += 1;
    }
    j += 1;
  }
  if (j === i) return undefined;
  return { url: unescapeMarkdown(text.slice(i, j)), next: j };
}

function skipSpaces(text: string, i: number, allowNewline = true): number {
  while (i < text.length) {
    const ch = text[i];
    if (ch === " " || ch === "\t" || (allowNewline && ch === "\n")) {
      i += 1;
      continue;
    }
    break;
  }
  return i;
}

function scanTitle(text: string, i: number): { title: string; next: number } | undefined {
  const opener = text[i];
  if (opener !== '"' && opener !== "'" && opener !== "(") return undefined;
  const closer = opener === "(" ? ")" : opener;
  let j = i + 1;
  while (j < text.length) {
    if (text[j] === closer) {
      return { title: unescapeMarkdown(text.slice(i + 1, j)), next: j + 1 };
    }
    if (text[j] === "\n") return undefined;
    if (text[j] === "\\") j += 1;
    j += 1;
  }
  return undefined;
}

function findClosing(text: string, from: number, opener: "]" | ")"): number | undefined {
  let depth = 1;
  for (let i = from; i < text.length; i++) {
    const ch = text[i];
    if (ch === "\\") {
      i += 1;
      continue;
    }
    if (opener === "]" && ch === "[") depth += 1;
    else if (ch === opener) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return undefined;
}

function parseLinkOrImage(
  text: string,
  bang: number,
  bracket: number,
  origin: number,
  ctx: InlineContext,
): { node: LinkNode | ImageNode; next: number } | undefined {
  const close = findClosing(text, bracket + 1, "]");
  if (close === undefined) return undefined;

  const inner = text.slice(bracket + 1, close);
  const innerStart = origin + bracket + 1;
  let i = close + 1;
  let url = "";
  let title: string | undefined;
  let matched = false;

  if (text[i] === "(") {
    let j = skipSpaces(text, i + 1);
    const dest = j < text.length && text[j] !== ")" ? scanDestination(text, j) : { url: "", next: j };
    if (!dest) return undefined;
    j = skipSpaces(text, dest.next);
    if (text[j] === '"' || text[j] === "'" || text[j] === "(") {
      const scanned = scanTitle(text, j);
      if (!scanned) return undefined;
      title = scanned.title || undefined;
      j = skipSpaces(text, scanned.next);
    }
    if (text[j] !== ")") return undefined;
    url = dest.url;
    i = j + 1;
    matched = true;
  } else {
    let refLabel = inner;
    if (text[i] === "[") {
      const refClose = findClosing(text, i + 1, "]");
      if (refClose === undefined) return undefined;
      const label = text.slice(i + 1, refClose);
      if (label.length > 0) refLabel = label;
      i = refClose + 1;
    }
    const def = ctx.refs.get(normalizeRef(refLabel));
    if (!def) return undefined;
    url = def.url;
    title = def.title;
    matched = true;
  }

  if (!matched) return undefined;

  const children = parseInlines(inner, innerStart, ctx);
  const start = origin + bang;
  const end = origin + i;
  if (text[bang] === "!") {
    return {
      node: {
        type: "Image",
        range: range(start, end),
        url,
        title,
        isInline: true,
        children,
      },
      next: i,
    };
  }
  return {
    node: {
      type: "Link",
      range: range(start, end),
      url,
      title,
      children,
    },
    next: i,
  };
}

function normalizeRef(label: string): string {
  return label.trim().replace(/[ \t\n]+/g, " ").toLowerCase();
}

function scanAutolink(text: string, i: number): { node: LinkNode; next: number } | undefined {
  if (text[i] !== "<") return undefined;
  let j = i + 1;
  if (j >= text.length) return undefined;

  if (/^[a-zA-Z][a-zA-Z0-9+.-]{1,31}:/.test(text.slice(j))) {
    while (j < text.length && text[j] !== ">" && text[j] !== " " && text[j] !== "<") {
      j += 1;
    }
    if (text[j] !== ">" || j === i + 1) return undefined;
    const url = text.slice(i + 1, j);
    return linkNode(url, url, i, j + 1, true);
  }

  const email = text.slice(j).match(/^([a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*)>/);
  if (!email) return undefined;
  const address = email[1];
  return linkNode(`mailto:${address}`, address, i, i + 1 + email[0].length, true);
}

function linkNode(
  url: string,
  label: string,
  start: number,
  next: number,
  autolink: boolean,
): { node: LinkNode; next: number } {
  return {
    node: {
      type: "Link",
      range: range(start, next),
      url,
      autolink,
      children: [
        {
          type: "Text",
          content: label,
          textKind: "normal",
          range: range(start + (autolink ? 1 : 0), next - (autolink ? 1 : 0)),
        },
      ],
    },
    next,
  };
}

function scanPermissiveUrl(text: string, i: number): { node: LinkNode; next: number } | undefined {
  const slice = text.slice(i);
  const match = slice.match(/^(https?:\/\/[^\s<]+)/i) ?? slice.match(/^(www\.[^\s<]+)/i);
  if (!match) return undefined;
  let url = match[1];
  while (/[),.;:!?]$/.test(url)) url = url.slice(0, -1);
  if (url.length < 4) return undefined;
  const href = url.startsWith("www.") ? `http://${url}` : url;
  return {
    node: {
      type: "Link",
      range: range(i, i + url.length),
      url: href,
      autolink: true,
      children: [
        {
          type: "Text",
          content: url,
          textKind: "normal",
          range: range(i, i + url.length),
        },
      ],
    },
    next: i + url.length,
  };
}

function scanCodeSpan(text: string, i: number): { node: MarkdownInline; next: number } | undefined {
  if (text[i] !== "`") return undefined;
  const open = countRun(text, i, "`");
  let j = i + open;
  while (j < text.length) {
    if (text[j] === "`") {
      const close = countRun(text, j, "`");
      if (close === open) {
        let content = text.slice(i + open, j);
        if (
          content.length >= 2 &&
          content.startsWith(" ") &&
          content.endsWith(" ") &&
          content.trim() !== ""
        ) {
          content = content.slice(1, -1);
        }
        content = content.replace(/\n/g, " ");
        return {
          node: {
            type: "Code",
            content,
            range: range(i, j + close),
          },
          next: j + close,
        };
      }
      j += close;
      continue;
    }
    j += 1;
  }
  return undefined;
}

function scanMath(
  text: string,
  i: number,
): { node: MarkdownInline; next: number } | undefined {
  if (text[i] !== "$") return undefined;
  const display = text[i + 1] === "$";
  const open = display ? 2 : 1;
  if (!display && isSpace(text[i + 1])) return undefined;
  let j = i + open;
  if (j >= text.length) return undefined;
  while (j < text.length) {
    if (text[j] === "\\") {
      j += 2;
      continue;
    }
    if (text[j] === "$") {
      if (display) {
        if (text[j + 1] === "$") {
          const content = text.slice(i + 2, j);
          return {
            node: {
              type: "LatexMathDisplay",
              content,
              range: range(i, j + 2),
            },
            next: j + 2,
          };
        }
      } else {
        if (isSpace(text[j - 1])) return undefined;
        if (j + 1 < text.length && /[0-9]/.test(text[j + 1])) {
          j += 1;
          continue;
        }
        const content = text.slice(i + 1, j);
        if (content.length === 0) return undefined;
        return {
          node: {
            type: "LatexMathInline",
            content,
            range: range(i, j + 1),
          },
          next: j + 1,
        };
      }
    }
    j += 1;
  }
  return undefined;
}

function scanPaired(
  text: string,
  i: number,
  delim: string,
  type:
    | "Strikethrough"
    | "Spoiler"
    | "Highlight"
    | "Superscript"
    | "Subscript"
    | "Underline",
  origin: number,
  ctx: InlineContext,
): { node: MarkdownInline; next: number } | undefined {
  const n = delim.length;
  if (text.slice(i, i + n) !== delim) return undefined;
  if (isSpace(text[i + n])) return undefined;
  let j = i + n;
  while (j < text.length) {
    if (text[j] === "\\" ) {
      j += 2;
      continue;
    }
    if (text.slice(j, j + n) === delim && !isSpace(text[j - 1])) {
      const inner = text.slice(i + n, j);
      if (inner.length === 0) return undefined;
      const children = parseInlines(inner, origin + i + n, ctx);
      return {
        node: {
          type,
          children,
          range: range(origin + i, origin + j + n),
        } as MarkdownInline,
        next: j + n,
      };
    }
    j += 1;
  }
  return undefined;
}

function tokenize(text: string, origin: number, ctx: InlineContext): Item[] {
  const items: Item[] = [];
  let i = 0;
  const { flags } = ctx;

  while (i < text.length) {
    const ch = text[i];
    const abs = origin + i;

    if (ch === "\\") {
      if (text[i + 1] === "\n") {
        items.push({
          kind: "node",
          node: { type: "LineBreak", range: range(abs, abs + 2) },
        });
        i += 2;
        continue;
      }
      if (text[i + 1] && "\\\"#$%&'()*+,-./:;<=>?@[]^_`{|}~".includes(text[i + 1])) {
        pushText(items, text[i + 1], abs, abs + 2);
        i += 2;
        continue;
      }
      pushText(items, "\\", abs, abs + 1);
      i += 1;
      continue;
    }

    if (ch === "`") {
      const code = scanCodeSpan(text, i);
      if (code) {
        code.node.range = range(origin + code.node.range.start, origin + code.node.range.end);
        items.push({ kind: "node", node: code.node });
        i = code.next;
        continue;
      }
    }

    if (ch === "$" && flags.latexMath) {
      const math = scanMath(text, i);
      if (math) {
        math.node.range = range(origin + math.node.range.start, origin + math.node.range.end);
        items.push({ kind: "node", node: math.node });
        i = math.next;
        continue;
      }
    }

    if (ch === "\n") {
      const prev = items[items.length - 1];
      const hard =
        flags.hardSoftBreaks ||
        (prev?.kind === "text" && countTrailingSpacesOn(prev.value) >= 2);
      if (prev?.kind === "text" && countTrailingSpacesOn(prev.value) >= 2) {
        prev.value = prev.value.replace(/[ \t]+$/, "");
        prev.end -= countTrailingSpacesOn(text.slice(0, i));
      }
      items.push({
        kind: "node",
        node: {
          type: hard ? "LineBreak" : "SoftBreak",
          range: range(abs, abs + 1),
        },
      });
      i += 1;
      continue;
    }

    if (ch === " " && text[i + 1] === " " && text[i + 2] === "\n") {
      // handled via newline + trailing spaces
    }

    if (ch === "<") {
      const auto = scanAutolink(text, i);
      if (auto) {
        shiftRange(auto.node, origin);
        items.push({ kind: "node", node: auto.node });
        i = auto.next;
        continue;
      }
    }

    if (ctx.github && (text.startsWith("http", i) || text.startsWith("www.", i))) {
      const boundary = i === 0 || /[\s([{]'"]/.test(text[i - 1] ?? " ");
      if (boundary) {
        const auto = scanPermissiveUrl(text, i);
        if (auto) {
          shiftRange(auto.node, origin);
          items.push({ kind: "node", node: auto.node });
          i = auto.next;
          continue;
        }
      }
    }

    if (ch === "!" && text[i + 1] === "[") {
      const image = parseLinkOrImage(text, i, i + 1, origin, ctx);
      if (image) {
        items.push({ kind: "node", node: image.node });
        i = image.next;
        continue;
      }
    }

    if (ch === "[") {
      const link = parseLinkOrImage(text, i, i, origin, ctx);
      if (link) {
        items.push({ kind: "node", node: link.node });
        i = link.next;
        continue;
      }
    }

    if (ch === "&") {
      const rest = text.slice(i + 1).match(/^([a-zA-Z][a-zA-Z0-9]{1,47}|#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6});/);
      if (rest) {
        const decoded = decodeEntity(rest[1]);
        const end = abs + 1 + rest[0].length;
        pushText(items, decoded ?? rest[0], abs, end, decoded ? "entity" : "normal");
        if (!decoded) {
          const last = items[items.length - 1];
          if (last.kind === "text") last.value = `&${rest[0]}`;
        }
        i += 1 + rest[0].length;
        continue;
      }
    }

    if (text.startsWith("||", i)) {
      const spoiler = scanPaired(text, i, "||", "Spoiler", origin, ctx);
      if (spoiler) {
        items.push({ kind: "node", node: spoiler.node });
        i = spoiler.next;
        continue;
      }
    }

    if (flags.highlight && text.startsWith("==", i)) {
      const mark = scanPaired(text, i, "==", "Highlight", origin, ctx);
      if (mark) {
        items.push({ kind: "node", node: mark.node });
        i = mark.next;
        continue;
      }
    }

    if (flags.superscript && ch === "^") {
      const sup = scanPaired(text, i, "^", "Superscript", origin, ctx);
      if (sup) {
        items.push({ kind: "node", node: sup.node });
        i = sup.next;
        continue;
      }
    }

    if (ch === "~") {
      if (text.startsWith("~~", i)) {
        const del = scanPaired(text, i, "~~", "Strikethrough", origin, ctx);
        if (del) {
          items.push({ kind: "node", node: del.node });
          i = del.next;
          continue;
        }
      }
      if (flags.subscript) {
        const sub = scanPaired(text, i, "~", "Subscript", origin, ctx);
        if (sub) {
          items.push({ kind: "node", node: sub.node });
          i = sub.next;
          continue;
        }
      } else {
        const del = scanPaired(text, i, "~", "Strikethrough", origin, ctx);
        if (del) {
          items.push({ kind: "node", node: del.node });
          i = del.next;
          continue;
        }
      }
    }

    if (ch === "*" || ch === "_") {
      if (ch === "_" && flags.underline) {
        const under = scanPaired(text, i, "_", "Underline", origin, ctx);
        if (under) {
          items.push({ kind: "node", node: under.node });
          i = under.next;
          continue;
        }
        pushText(items, "_", abs, abs + 1);
        i += 1;
        continue;
      }
      const n = countRun(text, i, ch);
      const before = text[i - 1];
      const after = text[i + n];
      const { left, right } = flanking(before, after);
      let canOpen = left;
      let canClose = right;
      if (ch === "_") {
        canOpen = left && (!right || isPunct(before));
        canClose = right && (!left || isPunct(after));
      }
      items.push({
        kind: "delim",
        char: ch,
        n,
        canOpen,
        canClose,
        start: abs,
        end: abs + n,
      });
      i += n;
      continue;
    }

    pushText(items, ch, abs, abs + 1);
    i += 1;
  }

  return items;
}

function countTrailingSpacesOn(value: string): number {
  let n = 0;
  for (let i = value.length - 1; i >= 0; i--) {
    const code = value.charCodeAt(i);
    if (code !== 32 && code !== 9) break;
    n += 1;
  }
  return n;
}

function shiftRange(node: MarkdownInline, origin: number) {
  node.range = range(origin + node.range.start, origin + node.range.end);
  if ("children" in node && node.children) {
    for (const child of node.children) shiftRange(child, origin);
  }
}

function processEmphasis(items: Item[]): MarkdownInline[] {
  const openersBottom: Record<DelimChar, [number, number, number]> = {
    "*": [-1, -1, -1],
    "_": [-1, -1, -1],
  };

  for (let closer = 0; closer < items.length; closer++) {
    const close = items[closer];
    if (close.kind !== "delim" || !close.canClose) continue;

    const bottoms = openersBottom[close.char];
    const mod = close.n % 3;
    let opener = -1;
    for (let i = closer - 1; i > bottoms[mod]; i--) {
      const open = items[i];
      if (open.kind !== "delim" || open.char !== close.char || !open.canOpen) continue;
      if ((open.canClose || close.canOpen) && (open.n + close.n) % 3 === 0 && open.n % 3 !== 0 && close.n % 3 !== 0) {
        continue;
      }
      opener = i;
      break;
    }

    if (opener < 0) {
      bottoms[mod] = closer;
      if (!close.canOpen) {
        items[closer] = {
          kind: "text",
          value: close.char.repeat(close.n),
          start: close.start,
          end: close.end,
        };
      }
      continue;
    }

    const open = items[opener];
    if (open.kind !== "delim") continue;
    const use = open.n >= 2 && close.n >= 2 ? 2 : 1;
    const inner = flattenItems(items.slice(opener + 1, closer));
    const wrapped: MarkdownInline =
      use === 2
        ? { type: "Strong", children: inner, range: range(open.end - use, close.start + use) }
        : { type: "Emphasis", children: inner, range: range(open.end - use, close.start + use) };

    open.n -= use;
    open.end -= use;
    close.n -= use;
    close.start += use;

    const replacement: Item[] = [];
    if (open.n > 0) replacement.push(open);
    replacement.push({ kind: "node", node: wrapped });
    if (close.n > 0) replacement.push(close);
    items.splice(opener, closer - opener + 1, ...replacement);
    closer = opener + replacement.length - 1;
  }

  return flattenItems(items);
}

function flattenItems(items: Item[]): MarkdownInline[] {
  const nodes: MarkdownInline[] = [];
  for (const item of items) {
    if (item.kind === "node") nodes.push(item.node);
    else if (item.kind === "text") {
      nodes.push({
        type: "Text",
        content: item.value,
        textKind: item.textKind ?? "normal",
        range: range(item.start, item.end),
      });
    } else {
      nodes.push({
        type: "Text",
        content: item.char.repeat(item.n),
        textKind: "normal",
        range: range(item.start, item.end),
      });
    }
  }
  return mergeText(nodes);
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

export function parseInlines(text: string, origin: number, ctx: InlineContext): MarkdownInline[] {
  if (text.length === 0) return [];
  return processEmphasis(tokenize(text, origin, ctx));
}

export function markInlineImages(nodes: MarkdownInline[]): void {
  const hasNonImage = nodes.some((node) => node.type !== "Image");
  if (!hasNonImage) {
    for (const node of nodes) {
      if (node.type === "Image") node.isInline = false;
    }
    return;
  }
  for (const node of nodes) {
    if (node.type === "Image") node.isInline = true;
  }
}
