import {
  fg,
  fontStyle,
  pad,
  tableColumnMax,
} from "@/constants/tokens";
import type { MdTableColumn } from "./types";
import { Text, VStack } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  lineLimit,
  monospacedDigit,
  multilineTextAlignment,
  onGeometryChange,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";

type TableCellProps = {
  value: string;
  column: MdTableColumn;
  header?: boolean;
  width: number;
  onMeasure: (width: number) => void;
};

export function TableCell({
  value,
  column,
  header,
  width,
  onMeasure,
}: TableCellProps) {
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
