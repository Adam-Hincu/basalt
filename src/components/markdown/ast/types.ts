/** Parser contract (CommonMark + GFM). `parseMarkdown` emits this; `mdComponents` renders it. */

export type HeadingDepth = 1 | 2 | 3 | 4 | 5 | 6;

export type MdTableAlign = "leading" | "center" | "trailing";

export type MdTableCell = {
  type: "tableCell";
  children: MdInline[];
};

export type MdTableRow = {
  type: "tableRow";
  children: MdTableCell[];
};

export type MdInline =
  | { type: "text"; value: string }
  | { type: "strong"; children: MdInline[] }
  | { type: "emphasis"; children: MdInline[] }
  | { type: "delete"; children: MdInline[] }
  | { type: "inlineCode"; value: string }
  | { type: "link"; url: string; title?: string | null; children: MdInline[] }
  | { type: "image"; url: string; alt?: string | null; title?: string | null }
  | { type: "break" }
  | { type: "footnoteReference"; identifier: string; index: number }
  | { type: "html"; value: string };

export type MdListItem = {
  type: "listItem";
  checked?: boolean | null;
  spread?: boolean;
  children: MdBlock[];
};

export type MdList = {
  type: "list";
  ordered: boolean;
  start?: number | null;
  spread?: boolean;
  children: MdListItem[];
};

export type MdBlock =
  | { type: "paragraph"; children: MdInline[] }
  | { type: "heading"; depth: HeadingDepth; children: MdInline[] }
  | { type: "thematicBreak" }
  | { type: "blockquote"; children: MdBlock[] }
  | MdList
  | { type: "code"; lang?: string | null; meta?: string | null; value: string }
  | {
      type: "footnoteDefinition";
      identifier: string;
      index: number;
      children: MdBlock[];
    }
  | {
      type: "table";
      align: (MdTableAlign | null)[];
      children: MdTableRow[];
    }
  | { type: "html"; value: string };

export type MdRoot = {
  type: "root";
  children: MdBlock[];
};

export type MdListKind = "bullet" | "numbered" | "task";
