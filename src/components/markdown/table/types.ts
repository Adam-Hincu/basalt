import type { MdTableAlign } from "../ast";

export type MdTableColumn = {
  title: string;
  align?: MdTableAlign;
  numeric?: boolean;
};

export type MdTableProps = {
  columns: readonly (string | MdTableColumn)[];
  rows: readonly (readonly string[])[];
  caption?: string;
};
