import type {
  MarkdownAlign,
  TableCellNode,
  TableHeaderCellNode,
  TableNode,
} from "@/api/markdown";
import {
  fg,
  flexLeading,
  fontStyle,
  pad,
  space,
  tableColumnGap,
  tableColumnMax,
} from "@/constants/tokens";
import { Grid, ScrollView } from "@expo/ui/swift-ui";
import { frame, multilineTextAlignment } from "@expo/ui/swift-ui/modifiers";
import { MarkdownInlines } from "../MarkdownInline";

type MarkdownTableProps = {
  node: TableNode;
};

export function MarkdownTable({ node }: MarkdownTableProps) {
  const rows = node.children.flatMap((section) => section.children);

  return (
    <ScrollView axes="horizontal" showsIndicators={false} modifiers={[flexLeading]}>
      <Grid
        alignment="leadingFirstTextBaseline"
        horizontalSpacing={tableColumnGap}
        verticalSpacing={space.sm}
        modifiers={[flexLeading, pad.y("xs")]}
      >
        {rows.map((row, rowIndex) => (
          <Grid.Row key={`${row.range.start}-${rowIndex}`}>
            {row.children.map((cell, cellIndex) => (
              <MarkdownTableCell
                key={`${cell.range.start}-${cellIndex}`}
                node={cell}
              />
            ))}
          </Grid.Row>
        ))}
      </Grid>
    </ScrollView>
  );
}

function MarkdownTableCell({
  node,
}: {
  node: TableHeaderCellNode | TableCellNode;
}) {
  const header = node.type === "TableHeaderCell";
  return (
    <MarkdownInlines
      nodes={node.children}
      modifiers={[
        fontStyle(header ? "headline" : "body"),
        header ? fg.primary : fg.secondary,
        multilineTextAlignment(textAlign(node.align)),
        frame({ maxWidth: tableColumnMax, alignment: gridAlign(node.align) }),
      ]}
    />
  );
}

function textAlign(align: MarkdownAlign): "leading" | "center" | "trailing" {
  if (align === "center") return "center";
  if (align === "right") return "trailing";
  return "leading";
}

function gridAlign(
  align: MarkdownAlign,
): "leading" | "center" | "trailing" {
  return textAlign(align);
}
