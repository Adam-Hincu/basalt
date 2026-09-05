import type {
  MarkdownDocument,
  MarkdownHeading,
  MarkdownLinkRef,
  MarkdownNode,
  MarkdownTaskRef,
} from "./types";
import { walk } from "./events";

export function toPlainText(document: MarkdownDocument): string {
  const parts: string[] = [];
  walk(document.tree, {
    enter(node) {
      if (node.type === "Text" || node.type === "Code") parts.push(node.content);
      else if (node.type === "Fallback") parts.push(node.content);
      else if (node.type === "LineBreak") parts.push("\n");
      else if (node.type === "SoftBreak") parts.push(" ");
      else if (node.type === "ThematicBreak") parts.push("\n");
      else if (node.type === "CodeBlock") parts.push(node.content);
      else if (node.type === "FootnoteReference") parts.push(`[${node.index}]`);
    },
    leave(node) {
      if (
        node.type === "Paragraph" ||
        node.type === "Heading" ||
        node.type === "ListItem" ||
        node.type === "CodeBlock" ||
        node.type === "Fallback" ||
        node.type === "TableRow" ||
        node.type === "FootnoteDefinition"
      ) {
        if (parts.length > 0 && parts[parts.length - 1] !== "\n") parts.push("\n");
      }
    },
  });
  return parts.join("").replace(/\n+$/, "");
}

export function toOutline(document: MarkdownDocument): MarkdownHeading[] {
  const headings: MarkdownHeading[] = [];
  walk(document.tree, {
    enter(node) {
      if (node.type !== "Heading") return;
      headings.push({
        level: node.level,
        text: toInlineText(node),
        range: node.range,
      });
    },
  });
  return headings;
}

export function toLinks(document: MarkdownDocument): MarkdownLinkRef[] {
  const links: MarkdownLinkRef[] = [];
  walk(document.tree, {
    enter(node) {
      if (node.type !== "Link") return;
      links.push({
        url: node.url,
        title: node.title,
        text: toInlineText(node),
        range: node.range,
        autolink: node.autolink === true,
      });
    },
  });
  return links;
}

export function toTasks(document: MarkdownDocument): MarkdownTaskRef[] {
  const tasks: MarkdownTaskRef[] = [];
  walk(document.tree, {
    enter(node) {
      if (node.type !== "ListItem" || !node.task) return;
      tasks.push({
        index: node.task.index,
        checked: node.task.checked,
        text: toInlineText(node),
        range: node.range,
      });
    },
  });
  return tasks;
}

export function toInlineText(node: MarkdownNode): string {
  const parts: string[] = [];
  walk(node, {
    enter(child) {
      if (child === node) return;
      if (child.type === "Text" || child.type === "Code") parts.push(child.content);
      else if (child.type === "SoftBreak" || child.type === "LineBreak") parts.push(" ");
      else if (child.type === "FootnoteReference") parts.push(`[${child.index}]`);
    },
  });
  return parts.join("").trim();
}
