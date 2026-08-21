import {
  fg,
  fontStyle,
  pad,
  space,
  tableColumnGap,
  tableColumnMax,
} from "@/constants/tokens";
import type { MdTableAlign } from "@/markdown/syntax";
import { MdCaption } from "@/markdown/text";
import {
  Divider,
  HStack,
  Rectangle,
  ScrollView,
  Text,
  VStack,
  ZStack,
} from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  fixedSize,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  onGeometryChange,
  opacity,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";
import { useRef, useState } from "react";

export type { MdTableAlign };

export type MdTableColumn = {
  title: string;
  align?: MdTableAlign;
  numeric?: boolean;
};

type TableColumn = Required<Pick<MdTableColumn, "title">> &
  Pick<MdTableColumn, "align" | "numeric">;

function normalizeColumn(column: string | MdTableColumn): TableColumn {
  return typeof column === "string" ? { title: column } : column;
}

function sum(widths: readonly number[]) {
  return widths.reduce((total, width) => total + width, 0);
}

function contentWidth(widths: readonly number[]) {
  if (widths.length === 0) {
    return 0;
  }

  return sum(widths) + tableColumnGap * Math.max(0, widths.length - 1);
}

function TableCell({
  value,
  column,
  header,
  width,
  onMeasure,
}: {
  value: string;
  column: TableColumn;
  header?: boolean;
  width: number;
  onMeasure: (width: number) => void;
}) {
  const align = column.align ?? "leading";
  const assigned = width > 0;

  return (
    <VStack
      alignment={align}
      modifiers={[
        pad.y("lg"),
        assigned
          ? frame({ width, alignment: align })
          : frame({ maxWidth: tableColumnMax, alignment: align }),
        fixedSize({ horizontal: true, vertical: true }),
        onGeometryChange((geometry) => {
          if (assigned) {
            return;
          }

          const next = Math.ceil(geometry.width);
          if (next > 0) {
            onMeasure(next);
          }
        }),
      ]}
    >
      <Text
        modifiers={[
          fontStyle("subheadline", { weight: header ? "bold" : "regular" }),
          fg.primary,
          ...(column.numeric ? [monospacedDigit()] : []),
          multilineTextAlignment(align),
          lineLimit(),
          ...(assigned
            ? [frame({ maxWidth: Infinity, alignment: align })]
            : []),
          fixedSize({
            horizontal: !assigned,
            vertical: true,
          }),
          textSelection(true),
        ]}
      >
        {value}
      </Text>
    </VStack>
  );
}

function TableRow({
  cells,
  columns,
  header,
  widths,
  rowWidth,
  onMeasure,
}: {
  cells: readonly string[];
  columns: readonly TableColumn[];
  header?: boolean;
  widths: readonly number[];
  rowWidth: number;
  onMeasure: (index: number, width: number) => void;
}) {
  return (
    <ZStack alignment="topLeading">
      {rowWidth > 0 ? (
        <Rectangle
          modifiers={[frame({ width: rowWidth, height: 1 }), opacity(0)]}
        />
      ) : null}
      <HStack alignment="top" spacing={0}>
        {columns.flatMap((column, index) => {
          const cell = (
            <TableCell
              key={`${index}:${column.title}`}
              value={cells[index] ?? ""}
              column={column}
              header={header}
              width={widths[index] ?? 0}
              onMeasure={(width) => onMeasure(index, width)}
            />
          );

          if (index === columns.length - 1) {
            return [cell];
          }

          return [
            cell,
            <Rectangle
              key={`gap:${index}`}
              modifiers={[
                frame({ width: tableColumnGap, height: space.xxs }),
                opacity(0),
              ]}
            />,
          ];
        })}
      </HStack>
    </ZStack>
  );
}

export function MdTable({
  columns,
  rows,
  caption,
}: {
  columns: readonly (string | MdTableColumn)[];
  rows: readonly (readonly string[])[];
  caption?: string;
}) {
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
    <VStack
      alignment="leading"
      spacing={space.sm}
      modifiers={[
        frame({ maxWidth: Infinity, alignment: "leading" }),
        ...(caption ? [accessibilityLabel(caption)] : []),
      ]}
    >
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
                modifiers={
                  rowWidth > 0 ? [frame({ width: rowWidth })] : []
                }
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
      {caption ? <MdCaption>{caption}</MdCaption> : null}
    </VStack>
  );
}
