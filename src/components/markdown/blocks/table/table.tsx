import type { TableNode } from "@/api/markdown";
import { space } from "@/constants/tokens";
import { Divider, Rectangle, ScrollView, VStack } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  onGeometryChange,
  opacity,
} from "@expo/ui/swift-ui/modifiers";
import { tableFromNode } from "./layout";
import { TableRow } from "./row";
import { useTableLayout } from "./use-table-layout";

type MarkdownTableProps = {
  node: TableNode;
};

export function MarkdownTable({ node }: MarkdownTableProps) {
  const { columns, headerRows, rows } = tableFromNode(node);
  const allRows = [...headerRows, ...rows];
  const { widths, rowWidth, measureCell, measureSurface } = useTableLayout(
    columns.length,
    allRows.length,
  );

  if (columns.length === 0 || allRows.length === 0) return null;

  return (
    <VStack
      alignment="leading"
      modifiers={[
        frame({ maxWidth: Infinity, alignment: "leading" }),
        onGeometryChange((geometry) => measureSurface(geometry.width)),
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
          modifiers={[
            frame(
              rowWidth > 0
                ? { width: rowWidth, alignment: "leading" }
                : { alignment: "leading" },
            ),
          ]}
        >
          {headerRows.map((row, index) => (
            <VStack
              key={row.key}
              alignment="leading"
              spacing={0}
              modifiers={rowWidth > 0 ? [frame({ width: rowWidth })] : []}
            >
              {index > 0 && <Divider />}
              <TableRow
                cells={row.cells}
                columns={columns}
                header
                widths={widths}
                rowWidth={rowWidth}
                onMeasure={(column, width) =>
                  measureCell(`h:${index}`, column, width)
                }
              />
            </VStack>
          ))}

          {rows.map((row, index) => (
            <VStack
              key={row.key}
              alignment="leading"
              spacing={0}
              modifiers={rowWidth > 0 ? [frame({ width: rowWidth })] : []}
            >
              {(headerRows.length > 0 || index > 0) && <Divider />}
              <TableRow
                cells={row.cells}
                columns={columns}
                header={row.header}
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
  );
}
