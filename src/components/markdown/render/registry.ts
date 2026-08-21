import {
  MdCodeBlock,
  MdDocument,
  MdImage,
  MdQuote,
  MdRule,
} from "../blocks";
import {
  MdBulletItem,
  MdBulletList,
  MdNumberedItem,
  MdNumberedList,
  MdTask,
  MdTaskList,
} from "../lists";
import { MdTable } from "../table";
import {
  MdBreak,
  MdCodeSpan,
  MdDelete,
  MdEmphasis,
  MdFootnote,
  MdHeading,
  MdLink,
  MdParagraph,
  MdStrong,
} from "../text";

/** AST `type` → component. Lists: `resolveListKind` then bullet / numbered / task. */
export const mdComponents = {
  root: MdDocument,
  heading: MdHeading,
  paragraph: MdParagraph,
  thematicBreak: MdRule,
  break: MdBreak,
  blockquote: MdQuote,
  bulletList: MdBulletList,
  numberedList: MdNumberedList,
  taskList: MdTaskList,
  bulletItem: MdBulletItem,
  numberedItem: MdNumberedItem,
  taskItem: MdTask,
  code: MdCodeBlock,
  image: MdImage,
  footnoteDefinition: MdFootnote,
  table: MdTable,
  strong: MdStrong,
  emphasis: MdEmphasis,
  delete: MdDelete,
  inlineCode: MdCodeSpan,
  link: MdLink,
} as const;

export type MdComponentMap = typeof mdComponents;
