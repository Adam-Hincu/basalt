import type { TableNode, TableRowNode } from "@/api/markdown";
import { tableColumnGap } from "@/constants/tokens";
import {
  toTableAlign,
  type MarkdownTableModel,
  type TableColumn,
  type TableRowModel,
} from "./types";

export function normalizeColumns(
  columns: readonly TableColumn[],
  columnCount: number,
): TableColumn[] {
  return Array.from({ length: columnCount }, (_, index) => ({
    align: columns[index]?.align ?? "leading",
  }));
}

export function getContentWidth(widths: readonly number[]): number {
  if (widths.length === 0) return 0;

  const columnsWidth = widths.reduce((total, width) => total + width, 0);
  const gapsWidth = tableColumnGap * Math.max(0, widths.length - 1);
  return columnsWidth + gapsWidth;
}

export function tableFromNode(node: TableNode): MarkdownTableModel {
  const head = node.children.find((section) => section.type === "TableHead");
  const body = node.children.find((section) => section.type === "TableBody");
  const headerSource = head?.children ?? [];
  const bodySource = body?.children ?? [];
  const firstRow = headerSource[0] ?? bodySource[0];
  const columnCount = Math.max(node.colCount, firstRow?.children.length ?? 0);

  const columns = normalizeColumns(
    Array.from({ length: columnCount }, (_, index) => ({
      align: toTableAlign(firstRow?.children[index]?.align ?? "default"),
    })),
    columnCount,
  );

  return {
    columns,
    headerRows: headerSource.map((row) => mapRow(row, columns, true)),
    rows: bodySource.map((row) => mapRow(row, columns, false)),
  };
}

function mapRow(
  row: TableRowNode,
  columns: readonly TableColumn[],
  header: boolean,
): TableRowModel {
  return {
    key: `${row.range.start}`,
    header,
    cells: columns.map((_, index) => row.children[index]?.children ?? []),
  };
}
