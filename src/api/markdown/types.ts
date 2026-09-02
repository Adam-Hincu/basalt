import type { Md4cFlags } from "react-native-enriched-markdown";

/** Same flavors as `EnrichedMarkdownText`. */
export type MarkdownFlavor = "commonmark" | "github";

/** Inclusive-start, exclusive-end indexes into `MarkdownDocument.source`. */
export type MarkdownRange = {
  start: number;
  end: number;
};

export type MarkdownAlign = "left" | "center" | "right" | "default";

/**
 * MD4C text callback kinds. `br` / `softbr` are also represented as
 * `LineBreak` / `SoftBreak` nodes in the tree.
 */
export type MarkdownTextKind =
  | "normal"
  | "nullchar"
  | "code"
  | "math"
  | "entity"
  | "html";

export type MarkdownFlags = Md4cFlags & {
  /**
   * Keep consecutive blank lines as `Blank` blocks instead of collapsing
   * them. Present in current Enriched Markdown docs; ignored by 1.0.2 types.
   */
  preserveBlankLines?: boolean;
};

export type ResolvedMarkdownFlags = {
  underline: boolean;
  superscript: boolean;
  subscript: boolean;
  latexMath: boolean;
  highlight: boolean;
  hardSoftBreaks: boolean;
  preserveBlankLines: boolean;
};

export type MarkdownParseOptions = {
  /** @default "commonmark" — matches `EnrichedMarkdownText`. */
  flavor?: MarkdownFlavor;
  /** MD4C flags. Defaults match `EnrichedMarkdownText`. */
  flags?: MarkdownFlags;
};

type Ranged = {
  range: MarkdownRange;
};

export type TextNode = Ranged & {
  type: "Text";
  content: string;
  textKind: MarkdownTextKind;
};

export type LineBreakNode = Ranged & { type: "LineBreak" };
export type SoftBreakNode = Ranged & { type: "SoftBreak" };

export type CodeNode = Ranged & { type: "Code"; content: string };

export type LatexMathInlineNode = Ranged & {
  type: "LatexMathInline";
  content: string;
};

export type LatexMathDisplayNode = Ranged & {
  type: "LatexMathDisplay";
  content: string;
};

export type StrongNode = Ranged & { type: "Strong"; children: MarkdownInline[] };
export type EmphasisNode = Ranged & { type: "Emphasis"; children: MarkdownInline[] };
export type StrikethroughNode = Ranged & {
  type: "Strikethrough";
  children: MarkdownInline[];
};
export type UnderlineNode = Ranged & {
  type: "Underline";
  children: MarkdownInline[];
};
export type SuperscriptNode = Ranged & {
  type: "Superscript";
  children: MarkdownInline[];
};
export type SubscriptNode = Ranged & {
  type: "Subscript";
  children: MarkdownInline[];
};
export type HighlightNode = Ranged & {
  type: "Highlight";
  children: MarkdownInline[];
};
export type SpoilerNode = Ranged & { type: "Spoiler"; children: MarkdownInline[] };

export type LinkNode = Ranged & {
  type: "Link";
  url: string;
  title?: string;
  autolink?: boolean;
  children: MarkdownInline[];
};

export type ImageNode = Ranged & {
  type: "Image";
  url: string;
  title?: string;
  /** `false` when the image is the only child of a paragraph. */
  isInline: boolean;
  children: MarkdownInline[];
};

export type MarkdownInline =
  | TextNode
  | LineBreakNode
  | SoftBreakNode
  | CodeNode
  | LatexMathInlineNode
  | LatexMathDisplayNode
  | StrongNode
  | EmphasisNode
  | StrikethroughNode
  | UnderlineNode
  | SuperscriptNode
  | SubscriptNode
  | HighlightNode
  | SpoilerNode
  | LinkNode
  | ImageNode;

export type ParagraphNode = Ranged & {
  type: "Paragraph";
  children: MarkdownInline[];
};

export type HeadingNode = Ranged & {
  type: "Heading";
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: MarkdownInline[];
};

export type BlockquoteNode = Ranged & {
  type: "Blockquote";
  children: MarkdownBlock[];
};

export type UnorderedListNode = Ranged & {
  type: "UnorderedList";
  tight: boolean;
  mark: "-" | "*" | "+";
  children: ListItemNode[];
};

export type OrderedListNode = Ranged & {
  type: "OrderedList";
  tight: boolean;
  start: number;
  delimiter: "." | ")";
  children: ListItemNode[];
};

export type ListItemNode = Ranged & {
  type: "ListItem";
  children: MarkdownBlock[];
  task?: { checked: boolean; index: number };
};

export type CodeBlockNode = Ranged & {
  type: "CodeBlock";
  content: string;
  language?: string;
  /** Missing for indented code blocks. */
  fenceChar?: "`" | "~";
};

export type ThematicBreakNode = Ranged & { type: "ThematicBreak" };

export type BlankNode = Ranged & {
  type: "Blank";
  lineCount: number;
};

export type TableHeaderCellNode = Ranged & {
  type: "TableHeaderCell";
  align: MarkdownAlign;
  children: MarkdownInline[];
};

export type TableCellNode = Ranged & {
  type: "TableCell";
  align: MarkdownAlign;
  children: MarkdownInline[];
};

export type TableRowNode = Ranged & {
  type: "TableRow";
  children: Array<TableHeaderCellNode | TableCellNode>;
};

export type TableHeadNode = Ranged & {
  type: "TableHead";
  children: TableRowNode[];
};

export type TableBodyNode = Ranged & {
  type: "TableBody";
  children: TableRowNode[];
};

export type TableNode = Ranged & {
  type: "Table";
  colCount: number;
  headRowCount: number;
  bodyRowCount: number;
  children: Array<TableHeadNode | TableBodyNode>;
};

export type MarkdownBlock =
  | ParagraphNode
  | HeadingNode
  | BlockquoteNode
  | UnorderedListNode
  | OrderedListNode
  | CodeBlockNode
  | ThematicBreakNode
  | TableNode
  | LatexMathDisplayNode
  | BlankNode;

export type MarkdownNode =
  | { type: "Document"; range: MarkdownRange; children: MarkdownBlock[] }
  | MarkdownBlock
  | ListItemNode
  | TableHeadNode
  | TableBodyNode
  | TableRowNode
  | TableHeaderCellNode
  | TableCellNode
  | MarkdownInline;

export type DocumentNode = Extract<MarkdownNode, { type: "Document" }>;

export type MarkdownEventDetail = {
  level?: number;
  url?: string;
  title?: string;
  language?: string;
  fenceChar?: string;
  tight?: boolean;
  mark?: string;
  start?: number;
  delimiter?: string;
  isTask?: boolean;
  taskChecked?: boolean;
  taskIndex?: number;
  align?: MarkdownAlign;
  colCount?: number;
  headRowCount?: number;
  bodyRowCount?: number;
  autolink?: boolean;
  isInline?: boolean;
  lineCount?: number;
};

/**
 * SAX events matching MD4C's `enter_block` / `leave_block` / `enter_span` /
 * `leave_span` / `text` callbacks. Walk these, or the folded `tree`.
 */
export type MarkdownEvent =
  | {
      type: "enter_block";
      name: MarkdownNode["type"];
      start: number;
      detail?: MarkdownEventDetail;
    }
  | {
      type: "leave_block";
      name: MarkdownNode["type"];
      end: number;
    }
  | {
      type: "enter_span";
      name: MarkdownInline["type"];
      start: number;
      detail?: MarkdownEventDetail;
    }
  | {
      type: "leave_span";
      name: MarkdownInline["type"];
      end: number;
    }
  | {
      type: "text";
      textKind: MarkdownTextKind | "br" | "softbr";
      value: string;
      start: number;
      end: number;
    };

/**
 * How `flavor="github"` splits a document for native rendering:
 * consecutive text blocks share one `EnrichedMarkdownText` TextView;
 * tables, fenced code, and display math become native block views.
 */
export type MarkdownSegmentKind = "text" | "view";

export type MarkdownSegment = {
  kind: MarkdownSegmentKind;
  /** Markdown slice to pass to `EnrichedMarkdownText`. */
  source: string;
  range: MarkdownRange;
  /** Always the native library — it owns parse+render for these nodes. */
  engine: "enriched-markdown";
  nodes: MarkdownBlock[];
};

export type MarkdownDocument = {
  source: string;
  flavor: MarkdownFlavor;
  flags: ResolvedMarkdownFlags;
  tree: DocumentNode;
  events: readonly MarkdownEvent[];
  segments: readonly MarkdownSegment[];
};

export type MarkdownHeading = {
  level: HeadingNode["level"];
  text: string;
  range: MarkdownRange;
};

export type MarkdownLinkRef = {
  url: string;
  title?: string;
  text: string;
  range: MarkdownRange;
  autolink: boolean;
};

export type MarkdownTaskRef = {
  index: number;
  checked: boolean;
  text: string;
  range: MarkdownRange;
};
