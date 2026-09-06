import { fg, fontStyle, pad, tableColumnMax } from "@/constants/tokens";
import { VStack } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  multilineTextAlignment,
  onGeometryChange,
  textSelection,
} from "@expo/ui/swift-ui/modifiers";
import { MarkdownInlines } from "../../MarkdownInline";
import type { TableAlign, TableCellValue, TableColumn } from "./types";

type TableCellProps = {
  value: TableCellValue;
  column: TableColumn;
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
  const alignment: TableAlign = column.align ?? "leading";
  const hasAssignedWidth = width > 0;

  return (
    <VStack
      alignment={alignment}
      modifiers={[
        pad.y("lg"),
        hasAssignedWidth
          ? frame({ width, alignment })
          : frame({ maxWidth: tableColumnMax, alignment }),
        fixedSize({ horizontal: true, vertical: true }),
        onGeometryChange((geometry) => {
          if (hasAssignedWidth) return;
          const measuredWidth = Math.ceil(geometry.width);
          if (measuredWidth > 0) onMeasure(measuredWidth);
        }),
      ]}
    >
      <MarkdownInlines
        nodes={value}
        wrap={hasAssignedWidth}
        modifiers={[
          fontStyle("subheadline", { weight: header ? "bold" : "regular" }),
          fg.primary,
          multilineTextAlignment(alignment),
          ...(hasAssignedWidth
            ? [frame({ maxWidth: Infinity, alignment })]
            : []),
          fixedSize({ horizontal: !hasAssignedWidth, vertical: true }),
          textSelection(true),
        ]}
      />
    </VStack>
  );
}
