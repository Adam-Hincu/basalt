/** Inclusive-start, exclusive-end indexes into `MarkdownDocument.source`. */
export type MarkdownRange = {
  start: number;
  end: number;
};

export type MarkdownAlign = "left" | "center" | "right" | "default";

export type MarkdownFlavor = "commonmark" | "github";

export type MarkdownTextKind =
  | "normal"
  | "nullchar"
  | "code"
  | "entity"
  | "html";

export type MarkdownFallbackKind =
  | "html"
  | "frontmatter"
  | "math"
  | "diagram"
  | "unknown";

export type MarkdownFlags = {
  /** `==highlight==` — default on. */
  highlight?: boolean;
  /** `||spoiler||` — default on. */
  spoiler?: boolean;
  /** Treat single newlines as hard breaks (`remark-breaks`). */
  hardSoftBreaks?: boolean;
};

export type ResolvedMarkdownFlags = {
  highlight: boolean;
  spoiler: boolean;
  hardSoftBreaks: boolean;
};

export type MarkdownParseOptions = {
  /** @default "github" — CommonMark plus GFM. */
  flavor?: MarkdownFlavor;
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
  alt: string;
  /** `false` when the image is the only child of a paragraph. */
  isInline: boolean;
  children: MarkdownInline[];
};

export type FootnoteReferenceNode = Ranged & {
  type: "FootnoteReference";
  identifier: string;
  label: string;
  index: number;
};

export type FallbackNode = Ranged & {
  type: "Fallback";
  kind: MarkdownFallbackKind;
  content: string;
  language?: string;
};

export type MarkdownInline =
  | TextNode
  | LineBreakNode
  | SoftBreakNode
  | CodeNode
  | StrongNode
  | EmphasisNode
  | StrikethroughNode
  | UnderlineNode
  | HighlightNode
  | SpoilerNode
  | LinkNode
  | ImageNode
  | FootnoteReferenceNode
  | FallbackNode;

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
  fenceChar?: "`" | "~";
};

export type ThematicBreakNode = Ranged & { type: "ThematicBreak" };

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

export type FootnoteDefinitionNode = Ranged & {
  type: "FootnoteDefinition";
  identifier: string;
  label: string;
  index: number;
  children: MarkdownBlock[];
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
  | FootnoteDefinitionNode
  | FallbackNode;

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
  identifier?: string;
  label?: string;
  index?: number;
  kind?: MarkdownFallbackKind;
};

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

export type MarkdownDocument = {
  source: string;
  flavor: MarkdownFlavor;
  flags: ResolvedMarkdownFlags;
  tree: DocumentNode;
  events: readonly MarkdownEvent[];
  /** remark / micromark — CommonMark + optional GFM. */
  engine: "remark";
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
