import type { MarkdownInline, MarkdownNode } from "./types";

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

const EXPO_MARKDOWN_ESCAPE = /([\\*_~`\[])/g;

/**
 * Rebuild a LocalizedStringKey fragment from parsed inlines. Expo UI `Text`
 * only keeps string children or direct `Text` nodes — wrapper components are
 * dropped — so the renderer must pass this string, not nested views.
 */
export function toExpoTextMarkdown(nodes: readonly MarkdownInline[]): string {
  return nodes.map(serializeExpoInline).join("");
}

function serializeExpoInline(node: MarkdownInline): string {
  switch (node.type) {
    case "Text":
      return node.content.replace(EXPO_MARKDOWN_ESCAPE, "\\$1");
    case "SoftBreak":
      return " ";
    case "LineBreak":
      return "\n";
    case "Strong":
      return wrapExpoMarkers(toExpoTextMarkdown(node.children), "**");
    case "Emphasis":
      return wrapExpoMarkers(toExpoTextMarkdown(node.children), "*");
    case "Strikethrough":
      return wrapExpoMarkers(toExpoTextMarkdown(node.children), "~~");
    // No marker for these inside other text: keep the words.
    case "Underline":
    case "Highlight":
    case "Spoiler":
      return toExpoTextMarkdown(node.children);
    case "Image":
      return node.alt.replace(EXPO_MARKDOWN_ESCAPE, "\\$1");
    case "Code":
      return serializeInlineCode(node.content);
    case "Link":
      return `[${toExpoTextMarkdown(node.children)}](${escapeLinkUrl(node.url)})`;
    default:
      return "";
  }
}

/**
 * LocalizedStringKey follows CommonMark flanking rules: `***foo ***` does not
 * close, so a lifted ``code`` sibling would eat the surrounding emphasis.
 * Keep the markers tight on the words and leave leading/trailing spaces outside.
 */
function wrapExpoMarkers(inner: string, marker: string): string {
  const match = inner.match(/^(\s*)([\s\S]*?)(\s*)$/);
  if (!match) return inner;
  const [, lead, core, trail] = match;
  if (core.length === 0) return inner;
  return `${lead}${marker}${core}${marker}${trail}`;
}

function serializeInlineCode(value: string): string {
  const ticks = value.match(/`+/g);
  const longest = ticks ? Math.max(...ticks.map((tick) => tick.length)) : 0;
  const fence = "`".repeat(longest + 1);
  const pad = value.startsWith("`") || value.endsWith("`") ? " " : "";
  return `${fence}${pad}${value}${pad}${fence}`;
}

function escapeLinkUrl(url: string): string {
  return url.replace(/([)\\])/g, "\\$1");
}

/**
 * Apple `InlinePresentationIntent` / `PresentationIntent` names for a node.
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
