import { tableColumnMax } from "@/constants/tokens";
import { useRef, useState } from "react";
import { getContentWidth } from "./layout";

type TableLayout = {
  widths: readonly number[];
  rowWidth: number;
  measureCell: (rowId: string, columnIndex: number, width: number) => void;
  measureSurface: (width: number) => void;
};

export function useTableLayout(
  columnCount: number,
  rowCount: number,
): TableLayout {
  const expectedReports = columnCount * rowCount;
  const seen = useRef(new Set<string>());
  const [surfaceWidth, setSurfaceWidth] = useState(0);
  const [measured, setMeasured] = useState<number[]>(() =>
    Array(columnCount).fill(0),
  );
  const [locked, setLocked] = useState(columnCount === 1);

  function measureCell(rowId: string, columnIndex: number, width: number) {
    const next = Math.min(tableColumnMax, width);
    seen.current.add(`${rowId}:${columnIndex}`);

    setMeasured((current) => {
      const previous = current[columnIndex] ?? 0;
      if (next <= previous) return current;

      const updated = current.slice();
      while (updated.length < columnCount) updated.push(0);
      updated[columnIndex] = next;
      return updated;
    });

    if (seen.current.size >= expectedReports) {
      setLocked(true);
    }
  }

  function measureSurface(width: number) {
    const next = Math.round(width);
    setSurfaceWidth((current) => (current === next ? current : next));
  }

  const widths =
    columnCount === 1
      ? [surfaceWidth > 0 ? surfaceWidth : tableColumnMax]
      : locked
        ? Array.from({ length: columnCount }, (_, index) => measured[index] ?? 0)
        : Array(columnCount).fill(0);

  const rowWidth =
    locked || columnCount === 1
      ? Math.max(getContentWidth(widths), surfaceWidth)
      : 0;

  return { widths, rowWidth, measureCell, measureSurface };
}
