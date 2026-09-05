import type { PhrasingContent, Root, Text } from "mdast";
import { visit } from "unist-util-visit";
import type { ResolvedMarkdownFlags } from "./types";

const SKIP = new Set(["code", "inlineCode", "html"]);

type MarkName = "highlight" | "spoiler";

/**
 * Lightweight paired-mark transform on top of remark.
 * GFM does not define these; Obsidian (`==`) and Discord (`||`) do.
 */
export function remarkMarks(flags: ResolvedMarkdownFlags) {
  return (tree: Root) => {
    if (!flags.highlight && !flags.spoiler) return;
    visit(tree, "text", (node, index, parent) => {
      if (index == null || !parent || SKIP.has(parent.type)) return;
      const next = splitMarks(node.value, flags);
      if (next.length === 1 && next[0].type === "text") return;
      parent.children.splice(index, 1, ...next);
      return index + next.length;
    });
  };
}

function splitMarks(value: string, flags: ResolvedMarkdownFlags): PhrasingContent[] {
  const marks: Array<{ delim: string; type: MarkName }> = [];
  if (flags.highlight) marks.push({ delim: "==", type: "highlight" });
  if (flags.spoiler) marks.push({ delim: "||", type: "spoiler" });

  const out: PhrasingContent[] = [];
  let i = 0;

  while (i < value.length) {
    let hit: { at: number; delim: string; type: MarkName; close: number } | undefined;
    for (const mark of marks) {
      const at = value.indexOf(mark.delim, i);
      if (at < 0) continue;
      if (isSpace(value[at + mark.delim.length])) continue;
      const close = findClose(value, at + mark.delim.length, mark.delim);
      if (close == null) continue;
      if (!hit || at < hit.at) {
        hit = { at, delim: mark.delim, type: mark.type, close };
      }
    }
    if (!hit) {
      pushText(out, value.slice(i));
      break;
    }
    if (hit.at > i) pushText(out, value.slice(i, hit.at));
    const inner = value.slice(hit.at + hit.delim.length, hit.close);
    out.push({
      type: hit.type,
      children: splitMarks(inner, flags),
    } as unknown as PhrasingContent);
    i = hit.close + hit.delim.length;
  }

  return out.length > 0 ? out : [{ type: "text", value }];
}

function findClose(value: string, from: number, delim: string): number | undefined {
  let j = from;
  while (j < value.length) {
    if (value.startsWith(delim, j) && !isSpace(value[j - 1])) {
      return j > from ? j : undefined;
    }
    j += 1;
  }
  return undefined;
}

function isSpace(ch: string | undefined): boolean {
  return ch === undefined || ch === " " || ch === "\t" || ch === "\n";
}

function pushText(out: PhrasingContent[], value: string) {
  if (value.length === 0) return;
  const last = out[out.length - 1];
  if (last?.type === "text") {
    (last as Text).value += value;
    return;
  }
  out.push({ type: "text", value });
}
