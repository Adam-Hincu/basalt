import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parse,
  toEnrichedMarkdownTextProps,
  toOutline,
  toPlainText,
  toTasks,
  toLinks,
  applePresentation,
} from "./index";

describe("markdown parse", () => {
  it("returns an empty document for empty and non-string input", () => {
    const empty = parse("");
    assert.equal(empty.tree.type, "Document");
    assert.equal(empty.tree.children.length, 0);
    assert.equal(parse(null).source, "");
    assert.equal(parse(undefined).source, "");
  });

  it("normalizes BOM, CR, CRLF, and null bytes", () => {
    const doc = parse("\uFEFFa\r\nb\rc\0d");
    assert.equal(doc.source, "a\nb\nc\uFFFDd");
  });

  it("parses ATX headings 1-6 and ignores 7 hashes", () => {
    const doc = parse("# a\n## b\n### c\n####### not");
    const types = doc.tree.children.map((node) => node.type);
    assert.deepEqual(types.slice(0, 3), ["Heading", "Heading", "Heading"]);
    const h1 = doc.tree.children[0];
    assert.equal(h1.type, "Heading");
    if (h1.type === "Heading") assert.equal(h1.level, 1);
    const outline = toOutline(doc);
    assert.equal(outline[0]?.text, "a");
    assert.equal(outline.length, 3);
  });

  it("parses setext headings instead of a following thematic break", () => {
    const doc = parse("Title\n===\n\nSecond\n---");
    assert.equal(doc.tree.children[0]?.type, "Heading");
    assert.equal(doc.tree.children[1]?.type, "Heading");
    const second = doc.tree.children[1];
    if (second.type === "Heading") assert.equal(second.level, 2);
  });

  it("parses emphasis, strong, and combined markers", () => {
    const doc = parse("a *em* b **strong** c ***both*** d");
    const types: string[] = [];
    const walk = (node: { type: string; children?: unknown[] }) => {
      types.push(node.type);
      for (const child of node.children ?? []) walk(child as { type: string; children?: unknown[] });
    };
    walk(doc.tree);
    assert.ok(types.includes("Emphasis"));
    assert.ok(types.includes("Strong"));
  });

  it("does not treat unmatched markers as emphasis", () => {
    const doc = parse("a * b");
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    assert.equal(para.children.some((child) => child.type === "Emphasis"), false);
    assert.equal(toPlainText(doc), "a * b");
  });

  it("parses links, images, autolinks, and reference links", () => {
    const doc = parse(
      '[a](https://example.com "t") ![alt](https://img.test)\n<https://expo.dev>\n[ref]\n\n[ref]: https://ref.test',
    );
    const links = toLinks(doc);
    assert.ok(links.some((link) => link.url === "https://example.com"));
    assert.ok(links.some((link) => link.url === "https://expo.dev" && link.autolink));
    assert.ok(links.some((link) => link.url === "https://ref.test"));
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    const image = para.children.find((child) => child.type === "Image");
    assert.ok(image);
    if (image?.type === "Image") {
      assert.equal(image.url, "https://img.test");
      assert.equal(image.isInline, true);
    }
  });

  it("marks a sole paragraph image as a block image", () => {
    const doc = parse("![solo](https://x.test)");
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    const image = para.children[0];
    assert.equal(image?.type, "Image");
    if (image.type === "Image") assert.equal(image.isInline, false);
  });

  it("parses nested lists, ordered start, and github task items", () => {
    const doc = parse(
      "- a\n  - nested\n\n1. first\n2. second\n\n- [x] done\n- [ ] todo",
      { flavor: "github" },
    );
    assert.equal(doc.tree.children[0]?.type, "UnorderedList");
    const ordered = doc.tree.children.find((node) => node.type === "OrderedList");
    assert.ok(ordered);
    if (ordered?.type === "OrderedList") assert.equal(ordered.start, 1);
    const tasks = toTasks(doc);
    assert.equal(tasks.length, 2);
    assert.equal(tasks[0]?.checked, true);
    assert.equal(tasks[0]?.index, 0);
    assert.equal(tasks[1]?.checked, false);
  });

  it("parses nested blockquotes", () => {
    const doc = parse("> one\n> > two");
    const quote = doc.tree.children[0];
    assert.equal(quote?.type, "Blockquote");
    if (quote.type !== "Blockquote") return;
    assert.ok(quote.children.some((child) => child.type === "Blockquote"));
  });

  it("parses fenced and indented code, including unclosed fences", () => {
    const fenced = parse("```js\nconst a = 1\n```");
    const code = fenced.tree.children[0];
    assert.equal(code?.type, "CodeBlock");
    if (code.type === "CodeBlock") {
      assert.equal(code.language, "js");
      assert.equal(code.fenceChar, "`");
      assert.equal(code.content, "const a = 1\n");
    }
    const open = parse("```\nstill code");
    assert.equal(open.tree.children[0]?.type, "CodeBlock");
    const indented = parse("    indented");
    assert.equal(indented.tree.children[0]?.type, "CodeBlock");
  });

  it("parses github tables with alignment", () => {
    const doc = parse("| a | b |\n| -: | :-: |\n| 1 | 2 |", { flavor: "github" });
    const table = doc.tree.children[0];
    assert.equal(table?.type, "Table");
    if (table.type !== "Table") return;
    assert.equal(table.colCount, 2);
    const head = table.children[0];
    assert.equal(head.type, "TableHead");
    const cell = head.children[0]?.children[0];
    assert.equal(cell?.type, "TableHeaderCell");
    if (cell?.type === "TableHeaderCell") assert.equal(cell.align, "right");
  });

  it("parses thematic breaks, hard breaks, and soft breaks", () => {
    const hr = parse("***");
    assert.equal(hr.tree.children[0]?.type, "ThematicBreak");
    const soft = parse("a\nb");
    const para = soft.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    assert.ok(para.children.some((child) => child.type === "SoftBreak"));
    const hard = parse("a  \nb");
    const hardPara = hard.tree.children[0];
    if (hardPara.type === "Paragraph") {
      assert.ok(hardPara.children.some((child) => child.type === "LineBreak"));
    }
    const forced = parse("a\nb", { flags: { hardSoftBreaks: true } });
    const forcedPara = forced.tree.children[0];
    if (forcedPara.type === "Paragraph") {
      assert.ok(forcedPara.children.some((child) => child.type === "LineBreak"));
    }
  });

  it("honors md4c flag extensions", () => {
    const math = parse("a $x$ b\n\n$$\ny\n$$");
    assert.ok(
      JSON.stringify(math.tree).includes("LatexMathInline") &&
        JSON.stringify(math.tree).includes("LatexMathDisplay"),
    );
    const off = parse("$x$", { flags: { latexMath: false } });
    assert.equal(JSON.stringify(off.tree).includes("LatexMathInline"), false);

    const highlight = parse("==hi==", { flags: { highlight: true } });
    assert.ok(JSON.stringify(highlight.tree).includes("Highlight"));

    const sup = parse("e^2^", { flags: { superscript: true } });
    assert.ok(JSON.stringify(sup.tree).includes("Superscript"));

    const sub = parse("H~2~O", { flags: { subscript: true } });
    assert.ok(JSON.stringify(sub.tree).includes("Subscript"));

    const strike = parse("~~no~~");
    assert.ok(JSON.stringify(strike.tree).includes("Strikethrough"));

    const under = parse("_u_", { flags: { underline: true } });
    assert.ok(JSON.stringify(under.tree).includes("Underline"));
    assert.equal(JSON.stringify(under.tree).includes("Emphasis"), false);

    const spoiler = parse("||secret||");
    assert.ok(JSON.stringify(spoiler.tree).includes("Spoiler"));
  });

  it("preserves blank lines when asked", () => {
    const doc = parse("a\n\n\nb", { flags: { preserveBlankLines: true } });
    assert.ok(doc.tree.children.some((node) => node.type === "Blank"));
    const blank = doc.tree.children.find((node) => node.type === "Blank");
    if (blank?.type === "Blank") assert.equal(blank.lineCount, 2);
  });

  it("segments github flavor into text and native views", () => {
    const source = "Hello\n\n```js\ncode\n```\n\n| a |\n| - |\n| b |\n\n$$\nx\n$$";
    const doc = parse(source, { flavor: "github" });
    const kinds = doc.segments.map((segment) => segment.kind);
    assert.deepEqual(kinds.filter((kind) => kind === "view").sort(), ["view", "view", "view"]);
    assert.ok(doc.segments.every((segment) => segment.engine === "enriched-markdown"));
    const common = parse(source, { flavor: "commonmark" });
    assert.equal(common.segments.length, 1);
    assert.equal(common.segments[0]?.kind, "text");
  });

  it("emits MD4C-style events that wrap the document", () => {
    const doc = parse("# Hi");
    assert.equal(doc.events[0]?.type, "enter_block");
    if (doc.events[0].type === "enter_block") assert.equal(doc.events[0].name, "Document");
    assert.equal(doc.events[doc.events.length - 1]?.type, "leave_block");
  });

  it("forwards flavor and flags to EnrichedMarkdownText props", () => {
    const doc = parse("**a**", {
      flavor: "github",
      flags: { highlight: true, latexMath: false },
    });
    const props = toEnrichedMarkdownTextProps(doc);
    assert.equal(props.markdown, "**a**");
    assert.equal(props.flavor, "github");
    assert.equal(props.md4cFlags?.highlight, true);
    assert.equal(props.md4cFlags?.latexMath, false);
  });

  it("maps headings onto Apple presentation intents", () => {
    const doc = parse("## Hello");
    const heading = doc.tree.children[0];
    const presentation = applePresentation(heading);
    assert.equal(presentation.block, "header");
    assert.equal(presentation.headerLevel, 2);
  });

  it("handles escaped punctuation, entities, and unicode", () => {
    const doc = parse("\\*not em\\* &amp; 🪨");
    assert.equal(toPlainText(doc).includes("*not em*"), true);
    assert.equal(toPlainText(doc).includes("&"), true);
    assert.equal(toPlainText(doc).includes("🪨"), true);
  });

  it("does not treat HTML as structure", () => {
    const doc = parse("<div>raw</div>");
    assert.equal(doc.tree.children[0]?.type, "Paragraph");
  });
});
