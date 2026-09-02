import type {
  BlankNode,
  CodeBlockNode,
  HeadingNode,
  ListItemNode,
  MarkdownBlock,
  OrderedListNode,
  ParagraphNode,
  ResolvedMarkdownFlags,
  TableNode,
  UnorderedListNode,
} from "./types";
import { parseInlines, markInlineImages, type InlineContext } from "./inlines";
import {
  isBlankLine,
  leadingColumns,
  normalizeLabel,
  skipColumns,
  splitLines,
  trimEndSpaces,
  unescapeMarkdown,
  range,
  type Line,
  type LinkRefDef,
} from "./source";

const MAX_NEST = 32;

type ListKind =
  | { type: "ul"; mark: "-" | "*" | "+" }
  | { type: "ol"; delimiter: "." | ")"; start: number };

type ListMarker = {
  kind: ListKind;
  markerSize: number;
  contentIndex: number;
  contentColumns: number;
  task?: { checked: boolean };
};

export type BlockParseResult = {
  blocks: MarkdownBlock[];
  refs: Map<string, LinkRefDef>;
};

export function parseBlocks(
  source: string,
  flags: ResolvedMarkdownFlags,
  github: boolean,
): BlockParseResult {
  const parser = new BlockParser(source, flags, github);
  const blocks = parser.parseDocument();
  indexTasks(blocks);
  return { blocks, refs: parser.refs };
}

class BlockParser {
  readonly lines: Line[];
  readonly source: string;
  readonly flags: ResolvedMarkdownFlags;
  readonly github: boolean;
  readonly refs: Map<string, LinkRefDef>;
  i = 0;

  constructor(
    source: string,
    flags: ResolvedMarkdownFlags,
    github: boolean,
    lines = splitLines(source),
    refs = new Map<string, LinkRefDef>(),
    readonly nest = 0,
  ) {
    this.source = source;
    this.flags = flags;
    this.github = github;
    this.lines = lines;
    this.refs = refs;
  }

  parseDocument(): MarkdownBlock[] {
    if (this.nest > MAX_NEST) return [];
    this.collectRefs();
    return this.parseSequence(0, () => this.i >= this.lines.length);
  }

  private collectRefs() {
    let inFence = false;
    let fenceChar = "";
    let fenceLen = 0;
    for (const line of this.lines) {
      const lead = leadingColumns(line.text);
      const rest = line.text.slice(lead.index);
      const open = rest.match(/^(`{3,}|~{3,})/);
      if (!inFence && open) {
        inFence = true;
        fenceChar = open[1][0];
        fenceLen = open[1].length;
        continue;
      }
      if (inFence) {
        let close = 0;
        while (rest[close] === fenceChar) close += 1;
        if (close >= fenceLen && rest.slice(close).trim() === "") {
          inFence = false;
        }
        continue;
      }
      if (lead.columns >= 4) continue;
      const match = rest.match(/^\[([^[\]]+)\]:\s*(\S+)(?:\s+("[^"]*"|'[^']*'|\([^)]*\)))?\s*$/);
      if (!match) continue;
      const label = normalizeLabel(match[1]);
      if (this.refs.has(label)) continue;
      let url = match[2];
      if (url.startsWith("<") && url.endsWith(">")) url = url.slice(1, -1);
      let title: string | undefined;
      if (match[3]) title = match[3].slice(1, -1);
      this.refs.set(label, { url: unescapeMarkdown(url), title });
    }
  }

  private inlineCtx(): InlineContext {
    return { flags: this.flags, github: this.github, refs: this.refs };
  }

  private parseSequence(indent: number, done: () => boolean, depth = 0): MarkdownBlock[] {
    const blocks: MarkdownBlock[] = [];
    if (depth > MAX_NEST) {
      while (!done() && this.i < this.lines.length) this.i += 1;
      return blocks;
    }
    while (!done() && this.i < this.lines.length) {
      const block = this.parseBlock(indent, depth);
      if (block) blocks.push(block);
    }
    return blocks;
  }

  private parseBlock(indent: number, depth: number): MarkdownBlock | undefined {
    const line = this.lines[this.i];
    if (!line) return undefined;

    if (isBlankLine(line.text)) {
      return this.parseBlanks();
    }

    const lead = leadingColumns(line.text);
    if (lead.columns - indent >= 4 && lead.columns >= indent + 4) {
      const indented = this.tryIndentedCode(indent);
      if (indented) return indented;
    }

    const fence = this.tryFence(indent);
    if (fence) return fence;

    const math = this.tryMathBlock(indent);
    if (math) return math;

    const atx = this.tryAtx(indent);
    if (atx) return atx;

    const hr = this.tryThematicBreak(indent);
    if (hr) return hr;

    const quote = this.tryQuote(indent, depth);
    if (quote) return quote;

    const list = this.tryList(indent, depth);
    if (list) return list;

    const table = this.github ? this.tryTable(indent) : undefined;
    if (table) return table;

    if (this.tryRefDef(indent)) return undefined;

    return this.parseParagraph(indent);
  }

  private parseBlanks(): BlankNode | undefined {
    const startLine = this.lines[this.i];
    let count = 0;
    while (this.i < this.lines.length && isBlankLine(this.lines[this.i].text)) {
      count += 1;
      this.i += 1;
    }
    if (!this.flags.preserveBlankLines) return undefined;
    const endLine = this.lines[this.i - 1];
    return {
      type: "Blank",
      lineCount: count,
      range: range(startLine.start, endLine.eol === this.source.length ? endLine.eol : endLine.eol + 1),
    };
  }

  private tryIndentedCode(indent: number): CodeBlockNode | undefined {
    const first = this.lines[this.i];
    const lead = leadingColumns(first.text);
    if (lead.columns < indent + 4) return undefined;
    if (this.looksLikeList(first.text, indent) || this.looksLikeFence(first.text, indent)) {
      return undefined;
    }

    const chunks: string[] = [];
    const start = first.start;
    let end = first.eol;
    while (this.i < this.lines.length) {
      const line = this.lines[this.i];
      if (isBlankLine(line.text)) {
        chunks.push("");
        end = line.eol;
        this.i += 1;
        continue;
      }
      const next = leadingColumns(line.text);
      if (next.columns < indent + 4) break;
      const skipped = skipColumns(line.text, 0, indent + 4);
      chunks.push(line.text.slice(skipped.index));
      end = line.eol;
      this.i += 1;
    }
    while (chunks.length > 0 && chunks[chunks.length - 1] === "") chunks.pop();
    if (chunks.length === 0) return undefined;
    return {
      type: "CodeBlock",
      content: `${chunks.join("\n")}\n`,
      range: range(start, end === this.source.length ? end : end + 1),
    };
  }

  private tryFence(indent: number): CodeBlockNode | undefined {
    const line = this.lines[this.i];
    const lead = leadingColumns(line.text);
    if (lead.columns - indent > 3) return undefined;
    const rest = line.text.slice(lead.index);
    const fenceChar = rest[0];
    if (fenceChar !== "`" && fenceChar !== "~") return undefined;
    let fenceLen = 0;
    while (rest[fenceLen] === fenceChar) fenceLen += 1;
    if (fenceLen < 3) return undefined;
    if (fenceChar === "`" && rest.slice(fenceLen).includes("`")) return undefined;

    const info = rest.slice(fenceLen).trim();
    const language = info.split(/\s+/)[0] || undefined;
    const start = line.start;
    this.i += 1;
    const body: string[] = [];
    while (this.i < this.lines.length) {
      const current = this.lines[this.i];
      const currentLead = leadingColumns(current.text);
      const currentRest = current.text.slice(currentLead.index);
      let close = 0;
      while (currentRest[close] === fenceChar) close += 1;
      if (
        currentLead.columns - indent <= 3 &&
        close >= fenceLen &&
        currentRest.slice(close).trim() === ""
      ) {
        this.i += 1;
        break;
      }
      const skip = skipColumns(current.text, 0, Math.min(lead.columns, indent + 3));
      body.push(current.text.slice(skip.index));
      this.i += 1;
    }
    const last = this.lines[Math.min(this.i, this.lines.length) - 1];
    return {
      type: "CodeBlock",
      content: body.length === 0 ? "" : `${body.join("\n")}\n`,
      language,
      fenceChar: fenceChar as "`" | "~",
      range: range(start, last.eol === this.source.length ? last.eol : last.eol + 1),
    };
  }

  private tryMathBlock(indent: number): MarkdownBlock | undefined {
    if (!this.flags.latexMath) return undefined;
    const line = this.lines[this.i];
    const lead = leadingColumns(line.text);
    if (lead.columns - indent > 3) return undefined;
    const rest = line.text.slice(lead.index).trim();
    if (!rest.startsWith("$$")) return undefined;

    const start = line.start;
    if (rest.length > 2 && rest.endsWith("$$") && rest !== "$$") {
      this.i += 1;
      return {
        type: "LatexMathDisplay",
        content: rest.slice(2, rest.endsWith("$$") ? rest.length - 2 : undefined),
        range: range(start, line.eol === this.source.length ? line.eol : line.eol + 1),
      };
    }

    this.i += 1;
    const body: string[] = [];
    while (this.i < this.lines.length) {
      const current = this.lines[this.i];
      const trimmed = current.text.trim();
      this.i += 1;
      if (trimmed === "$$" || trimmed.endsWith("$$")) {
        if (trimmed !== "$$") body.push(trimmed.slice(0, trimmed.length - 2));
        break;
      }
      body.push(current.text.slice(Math.min(lead.index, current.text.length)));
    }
    const last = this.lines[this.i - 1];
    return {
      type: "LatexMathDisplay",
      content: body.join("\n"),
      range: range(start, last.eol === this.source.length ? last.eol : last.eol + 1),
    };
  }

  private tryAtx(indent: number): HeadingNode | undefined {
    const line = this.lines[this.i];
    const lead = leadingColumns(line.text);
    if (lead.columns - indent > 3) return undefined;
    const rest = line.text.slice(lead.index);
    let level = 0;
    while (rest[level] === "#") level += 1;
    if (level < 1 || level > 6) return undefined;
    if (rest[level] !== undefined && rest[level] !== " " && rest[level] !== "\t") {
      return undefined;
    }
    let content = rest.slice(level).replace(/^[ \t]+/, "");
    content = content.replace(/[ \t]+#+[ \t]*$/, "").replace(/[ \t]+$/, "");
    this.i += 1;
    const contentOrigin =
      line.start + lead.index + level + (rest[level] === " " || rest[level] === "\t" ? 1 : 0);
    const children = parseInlines(content, contentOrigin, this.inlineCtx());
    return {
      type: "Heading",
      level: level as HeadingNode["level"],
      children,
      range: range(line.start, line.eol === this.source.length ? line.eol : line.eol + 1),
    };
  }

  private tryThematicBreak(indent: number): MarkdownBlock | undefined {
    const line = this.lines[this.i];
    const lead = leadingColumns(line.text);
    if (lead.columns - indent > 3) return undefined;
    const rest = line.text.slice(lead.index);
    const mark = rest.trim()[0];
    if (mark !== "*" && mark !== "-" && mark !== "_") return undefined;
    let count = 0;
    for (let i = 0; i < rest.length; i++) {
      const ch = rest[i];
      if (ch === mark) count += 1;
      else if (ch !== " " && ch !== "\t") return undefined;
    }
    if (count < 3) return undefined;
    this.i += 1;
    return {
      type: "ThematicBreak",
      range: range(line.start, line.eol === this.source.length ? line.eol : line.eol + 1),
    };
  }

  private tryQuote(indent: number, depth: number): MarkdownBlock | undefined {
    const line = this.lines[this.i];
    if (!this.isQuote(line.text, indent)) return undefined;

    const start = line.start;
    const quoted: Line[] = [];
    while (this.i < this.lines.length) {
      const current = this.lines[this.i];
      if (isBlankLine(current.text)) break;
      if (this.isQuote(current.text, indent)) {
        quoted.push(this.stripQuote(current, indent));
        this.i += 1;
        continue;
      }
      if (this.interruptsParagraph(current.text, indent)) break;
      quoted.push({ ...current, text: current.text.slice(skipColumns(current.text, 0, indent).index) });
      this.i += 1;
    }
    const nested = new BlockParser(
      this.source,
      this.flags,
      this.github,
      quoted,
      this.refs,
      this.nest + 1,
    );
    const children = nested.parseDocument();
    const last = this.lines[this.i - 1];
    return {
      type: "Blockquote",
      children,
      range: range(start, last.eol === this.source.length ? last.eol : last.eol + 1),
    };
  }

  private tryList(indent: number, depth: number): UnorderedListNode | OrderedListNode | undefined {
    const first = this.parseListMarker(this.lines[this.i].text, indent);
    if (!first) return undefined;

    const start = this.lines[this.i].start;
    const items: ListItemNode[] = [];
    let tight = true;
    let kind = first.kind;

    while (this.i < this.lines.length) {
      const line = this.lines[this.i];
      if (isBlankLine(line.text)) {
        if (this.i + 1 >= this.lines.length) break;
        const next = this.parseListMarker(this.lines[this.i + 1].text, indent);
        if (!next || !sameList(kind, next.kind)) break;
        tight = false;
        this.i += 1;
        continue;
      }
      const marker = this.parseListMarker(line.text, indent);
      if (!marker || !sameList(kind, marker.kind)) break;
      const item = this.parseListItem(marker, indent, depth);
      if (item.loose) tight = false;
      items.push(item.node);
    }

    if (items.length === 0) return undefined;
    const last = items[items.length - 1];
    if (kind.type === "ul") {
      return {
        type: "UnorderedList",
        tight,
        mark: kind.mark,
        children: items,
        range: range(start, last.range.end),
      };
    }
    return {
      type: "OrderedList",
      tight,
      start: kind.start,
      delimiter: kind.delimiter,
      children: items,
      range: range(start, last.range.end),
    };
  }

  private parseListItem(marker: ListMarker, indent: number, depth: number): {
    node: ListItemNode;
    loose: boolean;
  } {
    const line = this.lines[this.i];
    const start = line.start;
    const itemIndent = marker.contentColumns;
    const firstText = line.text.slice(marker.contentIndex);
    this.i += 1;

    const itemLines: Line[] = [
      {
        text: firstText,
        start: line.start + marker.contentIndex,
        eol: line.eol,
      },
    ];

    while (this.i < this.lines.length) {
      const current = this.lines[this.i];
      if (isBlankLine(current.text)) {
        if (this.i + 1 >= this.lines.length) break;
        const peek = this.lines[this.i + 1];
        const peekLead = leadingColumns(peek.text);
        const peekMarker = this.parseListMarker(peek.text, indent);
        if (peekMarker && peekLead.columns < itemIndent) break;
        if (!isBlankLine(peek.text) && peekLead.columns < itemIndent && !this.isQuote(peek.text, indent)) {
          break;
        }
        itemLines.push({ text: "", start: current.start, eol: current.eol });
        this.i += 1;
        continue;
      }
      const lead = leadingColumns(current.text);
      if (this.parseListMarker(current.text, indent) && lead.columns < itemIndent) break;
      if (lead.columns < itemIndent && !this.isQuote(current.text, indent)) break;
      const skipped = skipColumns(current.text, 0, itemIndent);
      itemLines.push({
        text: current.text.slice(skipped.index),
        start: current.start + skipped.index,
        eol: current.eol,
      });
      this.i += 1;
    }

    const nested = new BlockParser(
      this.source,
      this.flags,
      this.github,
      itemLines,
      this.refs,
      this.nest + 1,
    );
    const children = nested.parseDocument();
    const last = this.lines[Math.max(0, this.i - 1)];
    const loose = children.length > 1 || itemLines.some((item, index) => index > 0 && item.text === "");
    return {
      loose,
      node: {
        type: "ListItem",
        children,
        range: range(start, last.eol === this.source.length ? last.eol : last.eol + 1),
        task: marker.task ? { checked: marker.task.checked, index: 0 } : undefined,
      },
    };
  }

  private tryTable(indent: number): TableNode | undefined {
    const headerLine = this.lines[this.i];
    if (this.i + 1 >= this.lines.length) return undefined;
    const delimLine = this.lines[this.i + 1];
    if (!headerLine.text.includes("|") || !delimLine.text.includes("|")) return undefined;
    const headerLead = leadingColumns(headerLine.text);
    if (headerLead.columns - indent > 3) return undefined;

    const aligns = parseDelimiterRow(stripIndent(delimLine.text, indent));
    if (!aligns) return undefined;
    const headers = splitTableRow(stripIndent(headerLine.text, indent));
    if (headers.length === 0) return undefined;
    while (headers.length < aligns.length) headers.push("");
    const colCount = aligns.length;
    const headerCells = headers.slice(0, colCount);

    const start = headerLine.start;
    this.i += 2;
    const bodyRows: string[][] = [];
    while (this.i < this.lines.length) {
      const current = this.lines[this.i];
      if (isBlankLine(current.text) || !current.text.includes("|")) break;
      if (this.interruptsParagraph(current.text, indent) && !current.text.includes("|")) break;
      const cells = splitTableRow(stripIndent(current.text, indent));
      while (cells.length < colCount) cells.push("");
      bodyRows.push(cells.slice(0, colCount));
      this.i += 1;
    }

    const ctx = this.inlineCtx();
    const headRow = {
      type: "TableRow" as const,
      range: range(headerLine.start, headerLine.eol),
      children: headerCells.map((cell, index) => ({
        type: "TableHeaderCell" as const,
        align: aligns[index],
        children: parseInlines(cell.trim(), headerLine.start, ctx),
        range: range(headerLine.start, headerLine.eol),
      })),
    };

    const body = bodyRows.map((cells, rowIndex) => {
      const sourceLine = this.lines[this.i - bodyRows.length + rowIndex];
      return {
        type: "TableRow" as const,
        range: range(sourceLine.start, sourceLine.eol),
        children: cells.map((cell, index) => ({
          type: "TableCell" as const,
          align: aligns[index],
          children: parseInlines(cell.trim(), sourceLine.start, ctx),
          range: range(sourceLine.start, sourceLine.eol),
        })),
      };
    });

    const last = this.lines[this.i - 1];
    return {
      type: "Table",
      colCount,
      headRowCount: 1,
      bodyRowCount: body.length,
      range: range(start, last.eol === this.source.length ? last.eol : last.eol + 1),
      children: [
        { type: "TableHead", children: [headRow], range: headRow.range },
        ...(body.length > 0
          ? [{ type: "TableBody" as const, children: body, range: range(body[0].range.start, body[body.length - 1].range.end) }]
          : []),
      ],
    };
  }

  private tryRefDef(indent: number): boolean {
    const line = this.lines[this.i];
    const lead = leadingColumns(line.text);
    if (lead.columns - indent > 3) return false;
    const rest = line.text.slice(lead.index);
    const match = rest.match(/^\[([^[\]]+)\]:\s*(\S+)(?:\s+("[^"]*"|'[^']*'|\([^)]*\)))?\s*$/);
    if (!match) return false;
    const label = normalizeLabel(match[1]);
    if (this.refs.has(label)) {
      this.i += 1;
      return true;
    }
    let url = match[2];
    if (url.startsWith("<") && url.endsWith(">")) url = url.slice(1, -1);
    url = unescapeMarkdown(url);
    let title: string | undefined;
    if (match[3]) title = match[3].slice(1, -1);
    this.refs.set(label, { url, title });
    this.i += 1;
    return true;
  }

  private parseParagraph(indent: number): ParagraphNode | HeadingNode {
    const startLine = this.lines[this.i];
    const parts: { text: string; start: number }[] = [];

    while (this.i < this.lines.length) {
      const line = this.lines[this.i];
      if (isBlankLine(line.text)) break;
      const setext = parts.length > 0 ? this.trySetextUnderline(line.text, indent) : undefined;
      if (parts.length > 0 && setext) {
        this.i += 1;
        const joined = parts.map((part) => part.text).join("\n");
        const children = parseInlines(joined, parts[0].start, this.inlineCtx());
        markInlineImages(children);
        const last = this.lines[this.i - 1];
        return {
          type: "Heading",
          level: setext,
          children,
          range: range(startLine.start, last.eol === this.source.length ? last.eol : last.eol + 1),
        };
      }
      if (parts.length > 0 && this.interruptsParagraph(line.text, indent)) break;
      const skipped = skipColumns(line.text, 0, indent);
      parts.push({ text: line.text.slice(skipped.index), start: line.start + skipped.index });
      this.i += 1;
    }

    const joined = parts.map((part) => part.text).join("\n");
    const children = parseInlines(joined, parts[0]?.start ?? startLine.start, this.inlineCtx());
    markInlineImages(children);
    const last = this.lines[this.i - 1] ?? startLine;
    return {
      type: "Paragraph",
      children,
      range: range(startLine.start, last.eol === this.source.length ? last.eol : last.eol + 1),
    };
  }

  private trySetextUnderline(text: string, indent: number): 1 | 2 | undefined {
    const lead = leadingColumns(text);
    if (lead.columns - indent > 3) return undefined;
    const rest = trimEndSpaces(text.slice(lead.index));
    if (rest.length === 0) return undefined;
    if (/^=+$/.test(rest)) return 1;
    if (/^-+$/.test(rest) && rest.length >= 1) return 2;
    return undefined;
  }

  private interruptsParagraph(text: string, indent: number): boolean {
    if (isBlankLine(text)) return true;
    if (this.isQuote(text, indent)) return true;
    if (this.looksLikeFence(text, indent)) return true;
    if (this.looksLikeAtx(text, indent)) return true;
    if (this.looksLikeHr(text, indent)) return true;
    const marker = this.parseListMarker(text, indent);
    if (marker) {
      if (marker.kind.type === "ul") return true;
      return marker.kind.start === 1;
    }
    if (this.github && text.includes("|") && this.i + 1 < this.lines.length) {
      if (parseDelimiterRow(stripIndent(this.lines[this.i + 1].text, indent))) return true;
    }
    return false;
  }

  private looksLikeAtx(text: string, indent: number): boolean {
    const lead = leadingColumns(text);
    if (lead.columns - indent > 3) return false;
    const rest = text.slice(lead.index);
    let n = 0;
    while (rest[n] === "#") n += 1;
    return n >= 1 && n <= 6 && (rest[n] === undefined || rest[n] === " " || rest[n] === "\t");
  }

  private looksLikeHr(text: string, indent: number): boolean {
    return this.tryThematicBreakPeek(text, indent);
  }

  private tryThematicBreakPeek(text: string, indent: number): boolean {
    const lead = leadingColumns(text);
    if (lead.columns - indent > 3) return false;
    const rest = text.slice(lead.index);
    const mark = rest.trim()[0];
    if (mark !== "*" && mark !== "-" && mark !== "_") return false;
    let count = 0;
    for (let i = 0; i < rest.length; i++) {
      const ch = rest[i];
      if (ch === mark) count += 1;
      else if (ch !== " " && ch !== "\t") return false;
    }
    return count >= 3;
  }

  private looksLikeFence(text: string, indent: number): boolean {
    const lead = leadingColumns(text);
    if (lead.columns - indent > 3) return false;
    const rest = text.slice(lead.index);
    const ch = rest[0];
    if (ch !== "`" && ch !== "~") return false;
    let n = 0;
    while (rest[n] === ch) n += 1;
    return n >= 3;
  }

  private looksLikeList(text: string, indent: number): boolean {
    return this.parseListMarker(text, indent) !== undefined;
  }

  private isQuote(text: string, indent: number): boolean {
    const lead = leadingColumns(text);
    if (lead.columns - indent > 3) return false;
    return text[lead.index] === ">";
  }

  private stripQuote(line: Line, indent: number): Line {
    const lead = leadingColumns(line.text);
    let index = lead.index;
    if (line.text[index] === ">") index += 1;
    if (line.text[index] === " ") index += 1;
    return {
      text: line.text.slice(index),
      start: line.start + index,
      eol: line.eol,
    };
  }

  private parseListMarker(text: string, indent: number): ListMarker | undefined {
    const lead = skipColumns(text, 0, indent + 3);
    if (lead.columns - indent > 3) return undefined;
    let i = lead.index;
    let kind: ListKind | undefined;
    if (text[i] === "-" || text[i] === "*" || text[i] === "+") {
      kind = { type: "ul", mark: text[i] as "-" | "*" | "+" };
      i += 1;
    } else if (text[i] >= "0" && text[i] <= "9") {
      const startIndex = i;
      while (i < text.length && text[i] >= "0" && text[i] <= "9") i += 1;
      if (i - startIndex > 9) return undefined;
      const delimiter = text[i];
      if (delimiter !== "." && delimiter !== ")") return undefined;
      kind = { type: "ol", delimiter, start: Number.parseInt(text.slice(startIndex, i), 10) };
      i += 1;
    }
    if (!kind) return undefined;
    if (text[i] !== undefined && text[i] !== " " && text[i] !== "\t") return undefined;

    let task: { checked: boolean } | undefined;
    let contentIndex = i;
    if (text[i] === " " || text[i] === "\t") {
      contentIndex = i + 1;
      const after = text.slice(contentIndex);
      const taskMatch = this.github ? after.match(/^\[([ xX])\](?:[ \t]|$)(.*)$/) : undefined;
      if (taskMatch) {
        task = { checked: taskMatch[1] !== " " };
        contentIndex += 3;
        if (after[3] === " " || after[3] === "\t") contentIndex += 1;
      }
    }

    const markerSize = i - lead.index;
    const padding = contentIndex - i;
    const contentColumns = lead.columns + markerSize + Math.max(1, Math.min(padding, 4));
    return { kind, markerSize, contentIndex, contentColumns, task };
  }
}

function sameList(a: ListKind, b: ListKind): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "ul" && b.type === "ul") return a.mark === b.mark;
  if (a.type === "ol" && b.type === "ol") return a.delimiter === b.delimiter;
  return false;
}

function stripIndent(text: string, indent: number): string {
  return text.slice(skipColumns(text, 0, indent).index);
}

function splitTableRow(text: string): string[] {
  let row = text.trim();
  if (row.startsWith("|")) row = row.slice(1);
  if (row.endsWith("|")) row = row.slice(0, -1);
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < row.length; i++) {
    if (row[i] === "\\" && row[i + 1] === "|") {
      current += "|";
      i += 1;
      continue;
    }
    if (row[i] === "|") {
      cells.push(current);
      current = "";
      continue;
    }
    current += row[i];
  }
  cells.push(current);
  return cells;
}

function parseDelimiterRow(text: string): TableNode extends never ? never : import("./types").MarkdownAlign[] | undefined {
  const cells = splitTableRow(text);
  if (cells.length === 0) return undefined;
  const aligns: import("./types").MarkdownAlign[] = [];
  for (const cell of cells) {
    const trimmed = cell.trim();
    if (!/^:?-+:?$/.test(trimmed)) return undefined;
    const left = trimmed.startsWith(":");
    const right = trimmed.endsWith(":");
    if (left && right) aligns.push("center");
    else if (right) aligns.push("right");
    else if (left) aligns.push("left");
    else aligns.push("default");
  }
  return aligns;
}

function indexTasks(blocks: MarkdownBlock[], counter = { value: 0 }) {
  for (const block of blocks) {
    if (block.type === "UnorderedList" || block.type === "OrderedList") {
      for (const item of block.children) {
        if (item.task) item.task.index = counter.value++;
        indexTasks(item.children, counter);
      }
    } else if (block.type === "Blockquote") {
      indexTasks(block.children, counter);
    }
  }
}
