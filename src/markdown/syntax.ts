/**
 * Markdown token vocabulary (CommonMark + GitHub Flavored Markdown).
 *
 * Expo’s recommended inline path is SwiftUI `Text` with `markdownEnabled`
 * (LocalizedStringKey / cmark-gfm). That covers emphasis, strong, strikethrough,
 * inline code, and links. It does not render block constructs — headings as a
 * type ramp, lists, task items, quotes, fences, images, rules, footnotes, or
 * tables. Those map 1:1 onto the components in this module.
 *
 * Parsing a markdown string into these tokens is a later step. This file is the
 * contract the parser will emit and the components already implement.
 */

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
  | { type: "footnoteReference"; identifier: string }
  | { type: "html"; value: string };

export type MdListItem = {
  type: "listItem";
  checked?: boolean | null;
  spread?: boolean;
  children: MdBlock[];
};

export type MdBlock =
  | { type: "paragraph"; children: MdInline[] }
  | { type: "heading"; depth: HeadingDepth; children: MdInline[] }
  | { type: "thematicBreak" }
  | { type: "blockquote"; children: MdBlock[] }
  | {
      type: "list";
      ordered: boolean;
      start?: number | null;
      spread?: boolean;
      children: MdListItem[];
    }
  | { type: "code"; lang?: string | null; meta?: string | null; value: string }
  | {
      type: "footnoteDefinition";
      identifier: string;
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

/** Block token `type` → component that paints it. */
export const mdComponents = {
  root: "MdDocument",
  heading: "MdHeading",
  paragraph: "MdParagraph",
  thematicBreak: "MdRule",
  blockquote: "MdQuote",
  list: "MdList",
  listItem: "MdListItem",
  code: "MdCodeBlock",
  image: "MdFigure",
  footnoteDefinition: "MdFootnote",
  table: "MdTable",
  strong: "MdStrong",
  emphasis: "MdEmphasis",
  delete: "MdDelete",
  inlineCode: "MdCodeSpan",
  link: "MdLink",
} as const;
