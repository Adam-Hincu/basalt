import { space, tableColumnGap } from "@/constants/tokens";
import { TableCell } from "./cell";
import type { MdTableColumn } from "./types";
import { HStack, Rectangle, ZStack } from "@expo/ui/swift-ui";
import { frame, opacity } from "@expo/ui/swift-ui/modifiers";

type TableRowProps = {
  cells: readonly string[];
  columns: readonly MdTableColumn[];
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
