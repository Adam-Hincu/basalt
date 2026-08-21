import { fg, fontStyle, pad, space } from "@/constants/tokens";
import type { TableAlign } from "@/markdown/syntax";
import { MdPanel } from "@/markdown/panel";
import { Divider, Grid, ScrollView, Text } from "@expo/ui/swift-ui";
import {
  fixedSize,
  frame,
  gridCellUnsizedAxes,
  gridColumnAlignment,
  multilineTextAlignment,
  padding,
  scrollIndicators,
} from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

const columnAlign = {
  left: "leading",
  center: "center",
  right: "trailing",
} as const;

export function MdTable({ children }: { children: ReactNode }) {
  return (
    <MdPanel>
      <ScrollView
        axes="horizontal"
        showsIndicators
        modifiers={[
          frame({ maxWidth: Infinity, alignment: "leading" }),
          scrollIndicators("visible", "horizontal"),
        ]}
      >
        <Grid
          alignment="leadingFirstTextBaseline"
          horizontalSpacing={space.xl}
          verticalSpacing={0}
          modifiers={[
            padding({ bottom: space.lg }),
            fixedSize({ horizontal: true, vertical: false }),
          ]}
        >
          {children}
        </Grid>
      </ScrollView>
    </MdPanel>
  );
}

export function MdTableRow({
  children,
}: {
  header?: boolean;
  children: ReactNode;
}) {
  return (
    <>
      <Grid.Row>{children}</Grid.Row>
      <Divider modifiers={[gridCellUnsizedAxes("vertical")]} />
    </>
  );
}

export function MdTableCell({
  header,
  align = "left",
  wrap = false,
  children,
}: {
  header?: boolean;
  align?: Exclude<TableAlign, null>;
  wrap?: boolean;
  children: string;
}) {
  const sizing = wrap
    ? [
        frame({
          minWidth: space.xxxl * 3,
          maxWidth: space.xxxl * 5,
          alignment: "leading",
        }),
      ]
    : [fixedSize({ horizontal: true, vertical: false })];

  return (
    <Text
      markdownEnabled
      modifiers={[
        fontStyle("subheadline", {
          weight: header ? "semibold" : "regular",
        }),
        fg.primary,
        pad.y("lg"),
        multilineTextAlignment(columnAlign[align]),
        gridColumnAlignment(columnAlign[align]),
        ...sizing,
      ]}
    >
      {children}
    </Text>
  );
}
