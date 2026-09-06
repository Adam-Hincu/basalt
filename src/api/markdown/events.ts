import type {
    DocumentNode,
    MarkdownEvent,
    MarkdownEventDetail,
    MarkdownInline,
    MarkdownNode,
} from "./types";

const SPAN_TYPES = new Set<MarkdownInline["type"]>([
  "Link",
  "Strong",
  "Emphasis",
  "Strikethrough",
  "Underline",
  "Highlight",
  "Code",
  "Image",
  "Spoiler",
  "FootnoteReference",
]);

const TEXT_TYPES = new Set(["Text", "LineBreak", "SoftBreak"]);

export function eventsFromTree(tree: DocumentNode): MarkdownEvent[] {
  const events: MarkdownEvent[] = [];
  walkNode(tree, events, null);
  return events;
}

function walkNode(node: MarkdownNode, events: MarkdownEvent[], parent: MarkdownNode | null) {
  if (node.type === "Text") {
    events.push({
      type: "text",
      textKind: node.textKind,
      value: node.content,
      start: node.range.start,
      end: node.range.end,
    });
    return;
  }
  if (node.type === "LineBreak") {
    events.push({
      type: "text",
      textKind: "br",
      value: "",
      start: node.range.start,
      end: node.range.end,
    });
    return;
  }
  if (node.type === "SoftBreak") {
    events.push({
      type: "text",
      textKind: "softbr",
      value: "",
      start: node.range.start,
      end: node.range.end,
    });
    return;
  }

  const span = isSpan(node, parent);
  const detail = eventDetail(node);
  if (span) {
    events.push({
      type: "enter_span",
      name: node.type as MarkdownInline["type"],
      start: node.range.start,
      detail,
    });
  } else {
    events.push({
      type: "enter_block",
      name: node.type,
      start: node.range.start,
      detail,
    });
  }

  if (node.type === "Code") {
    events.push({
      type: "text",
      textKind: "code",
      value: node.content,
      start: node.range.start,
      end: node.range.end,
    });
  } else if (node.type === "CodeBlock" || node.type === "Fallback") {
    events.push({
      type: "text",
      textKind: node.type === "Fallback" ? "html" : "code",
      value: node.content,
      start: node.range.start,
      end: node.range.end,
    });
  } else if ("children" in node && node.children) {
    for (const child of node.children) {
      walkNode(child as MarkdownNode, events, node);
    }
  }

  if (span) {
    events.push({
      type: "leave_span",
      name: node.type as MarkdownInline["type"],
      end: node.range.end,
    });
  } else {
    events.push({
      type: "leave_block",
      name: node.type,
      end: node.range.end,
    });
  }
}

function isSpan(node: MarkdownNode, parent: MarkdownNode | null): boolean {
  if (node.type === "Fallback") {
    return parent !== null && parent.type !== "Document" && parent.type !== "Blockquote" &&
      parent.type !== "ListItem" && parent.type !== "FootnoteDefinition";
  }
  return SPAN_TYPES.has(node.type as MarkdownInline["type"]) && !TEXT_TYPES.has(node.type);
}

function eventDetail(node: MarkdownNode): MarkdownEventDetail | undefined {
  switch (node.type) {
    case "Heading":
      return { level: node.level };
    case "Link":
      return { url: node.url, title: node.title, autolink: node.autolink };
    case "Image":
      return { url: node.url, title: node.title, isInline: node.isInline };
    case "CodeBlock":
      return { language: node.language, fenceChar: node.fenceChar };
    case "UnorderedList":
      return { tight: node.tight, mark: node.mark };
    case "OrderedList":
      return { tight: node.tight, start: node.start, delimiter: node.delimiter };
    case "ListItem":
      return node.task
        ? { isTask: true, taskChecked: node.task.checked, taskIndex: node.task.index }
        : undefined;
    case "Table":
      return {
        colCount: node.colCount,
        headRowCount: node.headRowCount,
        bodyRowCount: node.bodyRowCount,
      };
    case "TableHeaderCell":
    case "TableCell":
      return { align: node.align };
    case "FootnoteReference":
    case "FootnoteDefinition":
      return { identifier: node.identifier, label: node.label, index: node.index };
    case "Fallback":
      return { kind: node.kind, language: node.language };
    default:
      return undefined;
  }
}

export type MarkdownVisitor = {
  enter?: (node: MarkdownNode, parent: MarkdownNode | null) => void | false;
  leave?: (node: MarkdownNode, parent: MarkdownNode | null) => void;
};

export function walk(
  node: MarkdownNode,
  visitor: MarkdownVisitor,
  parent: MarkdownNode | null = null,
) {
  const enter = visitor.enter?.(node, parent);
  if (enter === false) return;
  if ("children" in node && node.children) {
    for (const child of node.children) {
      walk(child as MarkdownNode, visitor, node);
    }
  }
  visitor.leave?.(node, parent);
}

export function childrenOf(node: MarkdownNode): MarkdownNode[] {
  if ("children" in node && node.children) {
    return node.children as MarkdownNode[];
  }
  return [];
}

export function isBlock(node: MarkdownNode, parent: MarkdownNode | null = null): boolean {
  return !isSpan(node, parent) && node.type !== "Text" && node.type !== "LineBreak" &&
    node.type !== "SoftBreak";
}
