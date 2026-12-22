import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applePresentation, expoTextMarkdownSupported, toExpoTextMarkdown } from "./native";
import { eventsFromTree } from "./events";
import { parse } from "./parse";
import { toLinks, toOutline, toPlainText, toTasks } from "./query";

describe("markdown parse", () => {
  it("returns an empty document for empty and non-string input", () => {
    const empty = parse("");
    assert.equal(empty.tree.type, "Document");
    assert.equal(empty.tree.children.length, 0);
    assert.equal(empty.engine, "remark");
    assert.equal(parse(null).source, "");
    assert.equal(parse(undefined).source, "");
  });

  it("normalizes BOM, CR, CRLF, and null bytes", () => {
    const doc = parse("\uFEFFa\r\nb\rc\0d");
    assert.equal(doc.source, "a\nb\nc\uFFFDd");
  });

  it("defaults to github flavor", () => {
    assert.equal(parse("a").flavor, "github");
    assert.equal(parse("a", { flavor: "commonmark" }).flavor, "commonmark");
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

  it("parses triple-underscore bold italic and emphasis that wraps inline code", () => {
    const underscores = parse("___Bold + italic with underscores___");
    const underscorePara = underscores.tree.children[0];
    assert.equal(underscorePara?.type, "Paragraph");
    if (underscorePara?.type !== "Paragraph") return;
    assert.equal(underscorePara.children[0]?.type, "Emphasis");
    const underscoreInner = underscorePara.children[0];
    if (underscoreInner?.type === "Emphasis") {
      assert.equal(underscoreInner.children[0]?.type, "Strong");
    }
    assert.equal(toPlainText(underscores), "Bold + italic with underscores");
    assert.equal(
      toExpoTextMarkdown(underscorePara.children),
      "***Bold + italic with underscores***",
    );

    const nested = parse("***Nested emphasis with `inline code`***");
    const nestedPara = nested.tree.children[0];
    assert.equal(nestedPara?.type, "Paragraph");
    if (nestedPara?.type !== "Paragraph") return;
    const types: string[] = [];
    const walk = (node: { type: string; children?: unknown[] }) => {
      types.push(node.type);
      for (const child of node.children ?? []) walk(child as { type: string; children?: unknown[] });
    };
    walk(nestedPara);
    assert.ok(types.includes("Emphasis"));
    assert.ok(types.includes("Strong"));
    assert.ok(types.includes("Code"));
    assert.match(toPlainText(nested), /Nested emphasis with/);
    assert.match(toPlainText(nested), /inline code/);

    const liftedEmphasis: Parameters<typeof toExpoTextMarkdown>[0] = [
      {
        type: "Emphasis",
        range: { start: 0, end: 1 },
        children: [
          {
            type: "Strong",
            range: { start: 0, end: 1 },
            children: [
              {
                type: "Text",
                content: "Nested emphasis with ",
                textKind: "normal",
                range: { start: 0, end: 1 },
              },
            ],
          },
        ],
      },
    ];
    assert.equal(toExpoTextMarkdown(liftedEmphasis), "***Nested emphasis with*** ");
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
    assert.ok(links.some((link) => link.url === "https://expo.dev"));
    assert.ok(links.some((link) => link.url === "https://ref.test"));
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    const image = para.children.find((child) => child.type === "Image");
    assert.ok(image);
    if (image?.type === "Image") {
      assert.equal(image.url, "https://img.test");
      assert.equal(image.alt, "alt");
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
      assert.equal(code.content.includes("const a = 1"), true);
    }
    const open = parse("```\nstill code");
    assert.equal(open.tree.children[0]?.type, "CodeBlock");
    const indented = parse("    indented");
    assert.equal(indented.tree.children[0]?.type, "CodeBlock");
  });

  it("parses github tables with alignment", () => {
    const doc = parse("| a | b |\n| -: | :-: |\n| 1 | 2 |");
    const table = doc.tree.children[0];
    assert.equal(table?.type, "Table");
    if (table?.type !== "Table") return;
    assert.equal(table.colCount, 2);
    const head = table.children[0];
    assert.equal(head.type, "TableHead");
    const cell = head.children[0]?.children[0];
    assert.equal(cell?.type, "TableHeaderCell");
    if (cell?.type === "TableHeaderCell") assert.equal(cell.align, "right");
  });

  it("does not parse tables in commonmark flavor", () => {
    const doc = parse("| a | b |\n| - | - |\n| 1 | 2 |", { flavor: "commonmark" });
    assert.equal(doc.tree.children.some((node) => node.type === "Table"), false);
  });

  it("parses thematic breaks, hard breaks, and soft breaks", () => {
    const hr = parse("***");
    assert.equal(hr.tree.children[0]?.type, "ThematicBreak");
    const soft = parse("a\nb");
    const para = soft.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    assert.ok(
      para.children.some((child) => child.type === "SoftBreak") ||
        para.children.some((child) => child.type === "Text" && child.content.includes("b")),
    );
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

  it("does not interpret math or latex", () => {
    const doc = parse("a $x$ b\n\n$$\ny\n$$");
    assert.equal(JSON.stringify(doc.tree).includes("Latex"), false);
    assert.equal(toPlainText(doc).includes("$x$"), true);
  });

  it("keeps mermaid and latex fences as code blocks", () => {
    const mermaid = parse("```mermaid\ngraph TD\nA-->B\n```");
    const diagram = mermaid.tree.children[0];
    assert.equal(diagram?.type, "CodeBlock");
    if (diagram?.type === "CodeBlock") {
      assert.equal(diagram.language, "mermaid");
      assert.ok(diagram.content.includes("graph TD"));
    }

    const math = parse("```latex\n\\frac{1}{2}\n```");
    const block = math.tree.children[0];
    assert.equal(block?.type, "CodeBlock");
    if (block?.type === "CodeBlock") assert.equal(block.language, "latex");
  });

  it("parses highlight, spoilers, and strikethrough", () => {
    const highlight = parse("==hi==");
    assert.ok(JSON.stringify(highlight.tree).includes("Highlight"));

    const off = parse("==hi==", { flags: { highlight: false } });
    assert.equal(JSON.stringify(off.tree).includes("Highlight"), false);

    const spoiler = parse("||secret||");
    assert.ok(JSON.stringify(spoiler.tree).includes("Spoiler"));

    const strike = parse("~~no~~");
    assert.ok(JSON.stringify(strike.tree).includes("Strikethrough"));
  });

  it("emits a code block for HTML instead of executing it", () => {
    const doc = parse("<div>raw</div>");
    const block = doc.tree.children[0];
    assert.equal(block?.type, "CodeBlock");
    if (block?.type === "CodeBlock") {
      assert.equal(block.language, "html");
      assert.ok(block.content.includes("<div>raw</div>"));
    }
  });

  it("shows inline HTML as code instead of interpreting tags", () => {
    const doc = parse(
      "and `inline code`, and <u>underlined HTML text</u>.",
    );
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para?.type !== "Paragraph") return;
    assert.equal(para.children.some((child) => child.type === "Underline"), false);
    const html = para.children.find(
      (child) => child.type === "Code" && child.content.includes("<u>"),
    );
    assert.ok(html);
    if (html?.type === "Code") {
      assert.match(html.content, /<u>underlined HTML text<\/u>/);
    }
    assert.equal(para.children.every(expoTextMarkdownSupported), true);
  });

  it("shows other phrasing HTML as code", () => {
    const doc = parse(
      "<strong>bold</strong> <em>em</em> <del>no</del> <mark>hi</mark> <kbd>Ctrl</kbd>",
    );
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para?.type !== "Paragraph") return;
    const types = para.children.map((child) => child.type);
    assert.equal(types.includes("Strong"), false);
    assert.equal(types.includes("Emphasis"), false);
    assert.equal(types.includes("Strikethrough"), false);
    assert.equal(types.includes("Highlight"), false);
    assert.ok(types.includes("Code"));
    assert.ok(
      para.children.some(
        (child) => child.type === "Code" && child.content.includes("<strong>"),
      ),
    );
  });

  it("drops HTML comments", () => {
    const doc = parse("before <!-- hidden --> after");
    assert.equal(toPlainText(doc), "before  after");
  });

  it("emits a code block for front matter", () => {
    const doc = parse("---\ntitle: Hi\n---\n\nBody");
    const first = doc.tree.children[0];
    assert.equal(first?.type, "CodeBlock");
    if (first?.type === "CodeBlock") {
      assert.equal(first.language, "yaml");
      assert.ok(first.content.includes("title: Hi"));
    }
  });

  it("keeps the words of marks nested in other text", () => {
    const para = parse("**bold ==marked== and ||hidden||**").tree.children[0];
    assert.equal(para.type, "Paragraph");
    if (para.type !== "Paragraph") return;
    assert.equal(toExpoTextMarkdown(para.children), "**bold marked and hidden**");
  });

  it("emits MD4C-style events that wrap the document", () => {
    const doc = parse("# Hi");
    const events = eventsFromTree(doc.tree);
    assert.equal(events[0]?.type, "enter_block");
    if (events[0].type === "enter_block") assert.equal(events[0].name, "Document");
    assert.equal(events[events.length - 1]?.type, "leave_block");
  });

  it("serializes inlines for Expo Text markdownEnabled", () => {
    const doc = parse("a **b** *c* ~~d~~ `e` [f](https://x.test)");
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para?.type !== "Paragraph") return;
    assert.equal(para.children.every(expoTextMarkdownSupported), true);
    const md = toExpoTextMarkdown(para.children);
    assert.match(md, /\*\*b\*\*/);
    assert.match(md, /\*c\*/);
    assert.match(md, /~~d~~/);
    assert.match(md, /`e`/);
    assert.match(md, /\[f\]\(https:\/\/x\.test\)/);
  });

  it("escapes literal markdown markers when serializing Expo Text", () => {
    const doc = parse("a * b and \\*c\\*");
    const para = doc.tree.children[0];
    assert.equal(para?.type, "Paragraph");
    if (para?.type !== "Paragraph") return;
    assert.equal(para.children.every(expoTextMarkdownSupported), true);
    assert.equal(toExpoTextMarkdown(para.children).includes("*"), true);
    assert.equal(toExpoTextMarkdown(para.children).includes("\\*"), true);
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
});
