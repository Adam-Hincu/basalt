import type { MarkdownAlign, MarkdownInline } from "@/api/markdown";

export type TableAlign = "leading" | "center" | "trailing";

export type TableColumn = {
  align?: TableAlign;
};

export type TableCellValue = readonly MarkdownInline[];

export type TableRowModel = {
  key: string;
  header?: boolean;
  cells: readonly TableCellValue[];
};

export type MarkdownTableModel = {
  columns: readonly TableColumn[];
  headerRows: readonly TableRowModel[];
  rows: readonly TableRowModel[];
};

export function toTableAlign(align: MarkdownAlign): TableAlign {
  if (align === "center") return "center";
  if (align === "right") return "trailing";
  return "leading";
}
