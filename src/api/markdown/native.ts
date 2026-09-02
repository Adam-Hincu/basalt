import type {
  EnrichedMarkdownTextProps,
  Md4cFlags,
} from "react-native-enriched-markdown";
import { flagsForEnrichedMarkdown } from "./options";
import type {
  MarkdownDocument,
  MarkdownInline,
  MarkdownNode,
} from "./types";

/**
 * Props `EnrichedMarkdownText` needs to render this document. The native
 * view parses the markdown itself with MD4C — this only forwards source,
 * flavor, and flags so JS and native stay aligned.
 */
export function toEnrichedMarkdownTextProps(
  document: MarkdownDocument,
): Pick<EnrichedMarkdownTextProps, "markdown" | "flavor" | "md4cFlags"> {
  return {
    markdown: document.source,
    flavor: document.flavor,
    md4cFlags: flagsForEnrichedMarkdown(document.flags) as Md4cFlags,
  };
}

/**
 * Expo UI `Text` `markdownEnabled` is SwiftUI `LocalizedStringKey` markdown:
 * bold, italic, strikethrough, inline code, and links. Block structure is
 * not interpreted. Use this only for inline-only fragments.
 */
export function expoTextMarkdownSupported(node: MarkdownInline): boolean {
  switch (node.type) {
    case "Text":
    case "Strong":
    case "Emphasis":
    case "Strikethrough":
    case "Code":
    case "Link":
    case "SoftBreak":
    case "LineBreak":
      return "children" in node
        ? node.children.every(expoTextMarkdownSupported)
        : true;
    default:
      return false;
  }
}

/**
 * Apple `InlinePresentationIntent` / `PresentationIntent` names for a node.
 * Future native text can map these onto `AttributedString` runs.
 *
 * @see https://developer.apple.com/documentation/foundation/inlinepresentationintent
 * @see https://developer.apple.com/documentation/foundation/presentationintent
 */
export type ApplePresentation = {
  inline?:
    | "emphasized"
    | "stronglyEmphasized"
    | "strikethrough"
    | "inlineCode"
    | "lineBreak";
  block?:
    | "paragraph"
    | "header"
    | "orderedList"
    | "unorderedList"
    | "listItem"
    | "codeBlock"
    | "blockQuote"
    | "thematicBreak"
    | "table"
    | "tableHeaderRow"
    | "tableRow"
    | "tableCell";
  headerLevel?: number;
};

export function applePresentation(node: MarkdownNode): ApplePresentation {
  switch (node.type) {
    case "Emphasis":
      return { inline: "emphasized" };
    case "Strong":
      return { inline: "stronglyEmphasized" };
    case "Strikethrough":
      return { inline: "strikethrough" };
    case "Code":
      return { inline: "inlineCode" };
    case "LineBreak":
      return { inline: "lineBreak" };
    case "Paragraph":
      return { block: "paragraph" };
    case "Heading":
      return { block: "header", headerLevel: node.level };
    case "OrderedList":
      return { block: "orderedList" };
    case "UnorderedList":
      return { block: "unorderedList" };
    case "ListItem":
      return { block: "listItem" };
    case "CodeBlock":
      return { block: "codeBlock" };
    case "Blockquote":
      return { block: "blockQuote" };
    case "ThematicBreak":
      return { block: "thematicBreak" };
    case "Table":
      return { block: "table" };
    case "TableHead":
      return { block: "tableHeaderRow" };
    case "TableRow":
      return { block: "tableRow" };
    case "TableHeaderCell":
    case "TableCell":
      return { block: "tableCell" };
    default:
      return {};
  }
}

type LooseAst = {
  type: string;
  content?: string;
  attributes?: Record<string, string | number | boolean>;
  children?: LooseAst[];
};

/**
 * Enriched Markdown's web AST shape (`ASTNode`). Useful if a future renderer
 * walks the same nodes the WASM parser emits.
 */
export function toEnrichedAst(document: MarkdownDocument): LooseAst {
  return toAstNode(document.tree);
}

function toAstNode(node: MarkdownNode): LooseAst {
  const next: LooseAst = { type: node.type };
  if ("content" in node && typeof node.content === "string") {
    next.content = node.content;
  }
  const attributes = astAttributes(node);
  if (attributes) next.attributes = attributes;
  if ("children" in node && node.children && node.children.length > 0) {
    next.children = node.children.map((child) => toAstNode(child as MarkdownNode));
  }
  return next;
}

function astAttributes(node: MarkdownNode): LooseAst["attributes"] | undefined {
  switch (node.type) {
    case "Heading":
      return { level: String(node.level) };
    case "Link":
      return { url: node.url, ...(node.title ? { title: node.title } : {}) };
    case "Image":
      return {
        url: node.url,
        ...(node.title ? { title: node.title } : {}),
        isInline: node.isInline,
      };
    case "CodeBlock":
      return {
        ...(node.language ? { language: node.language } : {}),
        ...(node.fenceChar ? { fenceChar: node.fenceChar } : {}),
      };
    case "ListItem":
      return node.task
        ? {
            isTask: "true",
            taskChecked: node.task.checked ? "true" : "false",
            taskIndex: node.task.index,
          }
        : undefined;
    case "Table":
      return {
        colCount: String(node.colCount),
        headRowCount: String(node.headRowCount),
        bodyRowCount: String(node.bodyRowCount),
      };
    case "TableHeaderCell":
    case "TableCell":
      return { align: node.align };
    default:
      return undefined;
  }
}
