import type { MdBlock, MdInline } from "../ast";

export function inlinesToPlain(nodes: readonly MdInline[]): string {
  return nodes.map(inlineToPlain).join("");
}

export function inlinesToMarkdown(nodes: readonly MdInline[]): string {
  return nodes.map(inlineToMarkdown).join("");
}

export function blocksToPlain(blocks: readonly MdBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "paragraph":
        case "heading":
          return inlinesToPlain(block.children);
        case "code":
          return block.value;
        case "blockquote":
          return blocksToPlain(block.children);
        case "list":
          return block.children
            .map((item) => blocksToPlain(item.children))
            .join(" ");
        case "footnoteDefinition":
          return blocksToPlain(block.children);
        default:
          return "";
      }
    })
    .filter(Boolean)
    .join(" ");
}

function inlineToPlain(inline: MdInline): string {
  switch (inline.type) {
    case "text":
    case "inlineCode":
    case "html":
      return inline.value;
    case "break":
      return "\n";
    case "image":
      return inline.alt ?? "";
    case "footnoteReference":
      return footnoteCallout(inline.index);
    case "strong":
    case "emphasis":
    case "delete":
    case "link":
      return inlinesToPlain(inline.children);
  }
}

function inlineToMarkdown(inline: MdInline): string {
  switch (inline.type) {
    case "text":
      return escapeMarkdown(inline.value);
    case "strong":
      return `**${inlinesToMarkdown(inline.children)}**`;
    case "emphasis":
      return `*${inlinesToMarkdown(inline.children)}*`;
    case "delete":
      return `~~${inlinesToMarkdown(inline.children)}~~`;
    case "inlineCode":
      return wrapInlineCode(inline.value);
    case "link": {
      const title = inline.title ? ` "${escapeAttr(inline.title)}"` : "";
      return `[${inlinesToMarkdown(inline.children)}](${inline.url}${title})`;
    }
    case "image": {
      const title = inline.title ? ` "${escapeAttr(inline.title)}"` : "";
      return `![${inline.alt ?? ""}](${inline.url}${title})`;
    }
    case "break":
      return "\n";
    case "footnoteReference":
      return footnoteCallout(inline.index);
    case "html":
      return "";
  }
}

const SUPER = ["⁰", "¹", "²", "³", "⁴", "⁵", "⁶", "⁷", "⁸", "⁹"] as const;

/** SwiftUI markdown has no footnote syntax; emit unicode superscripts instead of `[^id]`. */
export function footnoteCallout(index: number): string {
  return String(index).replace(/\d/g, (digit) => SUPER[Number(digit)] ?? digit);
}

export function footnoteListMarker(index: number): string {
  return `${index}.`;
}

function wrapInlineCode(value: string): string {
  if (!value.includes("`")) {
    return `\`${value}\``;
  }

  return `\`\` ${value} \`\``;
}

function escapeMarkdown(value: string): string {
  return value.replace(/([\\`*_[\]~])/g, "\\$1");
}

function escapeAttr(value: string): string {
  return value.replace(/"/g, '\\"');
}
