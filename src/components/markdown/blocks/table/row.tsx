import { space, tableColumnGap } from "@/constants/tokens";
import { HStack, Rectangle, ZStack } from "@expo/ui/swift-ui";
import { frame, opacity } from "@expo/ui/swift-ui/modifiers";
import { TableCell } from "./cell";
import type { TableCellValue, TableColumn } from "./types";

type TableRowProps = {
  cells: readonly TableCellValue[];
  columns: readonly TableColumn[];
  header?: boolean;
  widths: readonly number[];
  rowWidth: number;
  onMeasure: (index: number, width: number) => void;
};

export function TableRow({
  cells,
  columns,
  header,
  widths,
  rowWidth,
  onMeasure,
}: TableRowProps) {
  return (
    <ZStack alignment="topLeading">
      {rowWidth > 0 && (
        <Rectangle
          modifiers={[frame({ width: rowWidth, height: 1 }), opacity(0)]}
        />
      )}

      <HStack alignment="top" spacing={0}>
        {columns.flatMap((column, index) => {
          const cell = (
            <TableCell
              key={`${index}:${header ? "h" : "b"}`}
              value={cells[index] ?? []}
              column={column}
              header={header}
              width={widths[index] ?? 0}
              onMeasure={(width) => onMeasure(index, width)}
            />
          );

          return index === columns.length - 1
            ? [cell]
            : [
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
