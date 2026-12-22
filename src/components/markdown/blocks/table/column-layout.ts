import {
  toInlineText,
  type MarkdownAlign,
  type TableNode,
  type TableRowNode,
} from "@/api/markdown";
import {
  tableCharacterWidth,
  tableColumnGap,
  tableColumnMax,
} from "@/constants/tokens";

export type TableColumn = {
  align: "leading" | "center" | "trailing";
  /** Its text is long enough to need more than one line. */
  long: boolean;
};

const ALIGN: Record<MarkdownAlign, TableColumn["align"]> = {
  default: "leading",
  left: "leading",
  center: "center",
  right: "trailing",
};

/**
 * Sizes columns from the length of their text. Measuring the real cells would
 * take a second layout of the whole table; close is enough here, because it
 * only decides whether the table scrolls and which columns wrap.
 */
export function layoutTable(node: TableNode, availableWidth: number) {
  const rows: TableRowNode[] = node.children.flatMap(
    (section) => section.children,
  );
  let width = tableColumnGap * Math.max(0, node.colCount - 1);

  const columns = Array.from({ length: node.colCount }, (_, index) => {
    let characters = 0;
    for (const row of rows) {
      const cell = row.children[index];
      if (!cell) continue;
      characters = Math.max(characters, toInlineText(cell).length);
    }
    const natural = characters * tableCharacterWidth;
    width += Math.min(natural, tableColumnMax);
    return {
      align: ALIGN[rows[0]?.children[index]?.align ?? "default"],
      long: natural > tableColumnMax,
    } satisfies TableColumn;
  });

  return { rows, columns, scrolls: width > availableWidth };
}
