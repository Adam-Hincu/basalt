import { space, tableColumnGap, tableColumnMax } from "@/constants/tokens";
import { MdCaptioned } from "../shared";
import { TableRow } from "./row";
import type { MdTableColumn, MdTableProps } from "./types";
import { Divider, Rectangle, ScrollView, VStack } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  onGeometryChange,
  opacity,
} from "@expo/ui/swift-ui/modifiers";
import { useRef, useState } from "react";

function normalizeColumn(column: string | MdTableColumn): MdTableColumn {
  return typeof column === "string" ? { title: column } : column;
}

function contentWidth(widths: readonly number[]) {
  if (widths.length === 0) {
    return 0;
  }

  return (
    widths.reduce((total, width) => total + width, 0) +
    tableColumnGap * Math.max(0, widths.length - 1)
  );
}

export function MdTable({ columns, rows, caption }: MdTableProps) {
  const cols = columns.map(normalizeColumn);
  const expectedReports = cols.length * (rows.length + 1);
  const seen = useRef(new Set<string>());
  const [surfaceWidth, setSurfaceWidth] = useState(0);
  const [measured, setMeasured] = useState<number[]>(() => cols.map(() => 0));
  const [locked, setLocked] = useState(cols.length === 1);

  function measureCell(rowId: string, index: number, width: number) {
    const next = Math.min(tableColumnMax, width);
    seen.current.add(`${rowId}:${index}`);
    setMeasured((current) => {
      const prev = current[index] ?? 0;
      if (next <= prev) {
        return current;
      }

      const copy = current.slice();
      while (copy.length < cols.length) {
        copy.push(0);
      }
      copy[index] = next;
      return copy;
    });

    if (seen.current.size >= expectedReports) {
      setLocked(true);
    }
  }

  const widths =
    cols.length === 1
      ? [surfaceWidth > 0 ? surfaceWidth : tableColumnMax]
      : locked
        ? cols.map((_, index) => measured[index] ?? 0)
        : cols.map(() => 0);
  const rowWidth =
    locked || cols.length === 1
      ? Math.max(contentWidth(widths), surfaceWidth)
      : 0;

  return (
    <MdCaptioned caption={caption} label={caption}>
      <VStack
        alignment="leading"
        modifiers={[
          frame({ maxWidth: Infinity, alignment: "leading" }),
          onGeometryChange((geometry) => {
            const next = Math.round(geometry.width);
            setSurfaceWidth((current) => (current === next ? current : next));
          }),
        ]}
      >
        <ScrollView
          axes="horizontal"
          modifiers={[
            frame({ maxWidth: Infinity }),
            fixedSize({ horizontal: false, vertical: true }),
          ]}
        >
          <VStack
            alignment="leading"
            spacing={0}
            modifiers={
              rowWidth > 0
                ? [frame({ width: rowWidth, alignment: "leading" })]
                : [frame({ alignment: "leading" })]
            }
          >
            <TableRow
              cells={cols.map((column) => column.title)}
              columns={cols}
              header
              widths={widths}
              rowWidth={rowWidth}
              onMeasure={(index, width) => measureCell("h", index, width)}
            />
            {rows.map((row, index) => (
              <VStack
                key={index}
                alignment="leading"
                spacing={0}
                modifiers={rowWidth > 0 ? [frame({ width: rowWidth })] : []}
              >
                <Divider />
                <TableRow
                  cells={row}
                  columns={cols}
                  widths={widths}
                  rowWidth={rowWidth}
                  onMeasure={(column, width) =>
                    measureCell(String(index), column, width)
                  }
                />
              </VStack>
            ))}
            <Divider />
            <Rectangle
              modifiers={[
                frame({ height: space.md, maxWidth: Infinity }),
                opacity(0),
              ]}
            />
          </VStack>
        </ScrollView>
      </VStack>
    </MdCaptioned>
  );
}
