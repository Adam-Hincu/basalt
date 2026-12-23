import type { TableNode } from "@/api/markdown";
import { useScreenWidth } from "@/components/ui/screen-width";
import {
  fontStyle,
  pad,
  space,
  tableColumnGap,
  tableColumnMax,
} from "@/constants/tokens";
import { Divider, Grid, ScrollView, Text } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  gridCellUnsizedAxes,
  gridColumnAlignment,
  multilineTextAlignment,
} from "@expo/ui/swift-ui/modifiers";
import { Fragment } from "react";

import { MarkdownInlines } from "../../MarkdownInline";
import { layoutTable, type TableColumn } from "./column-layout";

const text = fontStyle("subheadline");
const headerText = fontStyle("subheadline", { weight: "bold" });
/** As wide as the table, without making it wider. */
const rule = [gridCellUnsizedAxes("horizontal")];
const scroll = [fixedSize({ horizontal: false, vertical: true })];

function cellModifiers(
  { align, long }: TableColumn,
  header: boolean,
  scrolls: boolean,
) {
  return [
    header ? headerText : text,
    multilineTextAlignment(align),
    // Beside other columns on one screen, SwiftUI shares out the width. A table
    // that scrolls has no width to share, so there long columns get their own.
    fixedSize({ horizontal: scrolls && !long, vertical: true }),
    ...(scrolls && long
      ? [frame({ width: tableColumnMax, alignment: align })]
      : []),
    pad.y("lg"),
    gridColumnAlignment(align),
  ];
}

/** A native grid, which sizes its columns itself. It scrolls if it is wide. */
export function MarkdownTable({ node }: { node: TableNode }) {
  const width = useScreenWidth();
  const { rows, columns, scrolls } = layoutTable(node, width - 2 * space.xl);
  if (rows.length === 0 || columns.length === 0) return null;

  const headerCells = columns.map((it) => cellModifiers(it, true, scrolls));
  const cells = columns.map((it) => cellModifiers(it, false, scrolls));

  const grid = (
    <Grid
      alignment="topLeading"
      horizontalSpacing={tableColumnGap}
      verticalSpacing={0}
    >
      {rows.map((row, rowIndex) => {
        const modifiers = rowIndex < node.headRowCount ? headerCells : cells;
        return (
          <Fragment key={rowIndex}>
            <Grid.Row>
              {row.children.map((cell, index) =>
                cell.children.length > 0 ? (
                  <MarkdownInlines
                    key={index}
                    nodes={cell.children}
                    modifiers={modifiers[index]}
                  />
                ) : (
                  // An empty cell still has to take its place in the row.
                  <Text key={index} modifiers={modifiers[index]}>
                    {" "}
                  </Text>
                ),
              )}
            </Grid.Row>
            <Divider modifiers={scrolls ? rule : undefined} />
          </Fragment>
        );
      })}
    </Grid>
  );

  return scrolls ? (
    <ScrollView axes="horizontal" modifiers={scroll}>
      {grid}
    </ScrollView>
  ) : (
    grid
  );
}
