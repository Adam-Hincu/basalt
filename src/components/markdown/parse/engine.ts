import MarkdownIt from "markdown-it";
import markdownItFootnote from "markdown-it-footnote";

/** CommonMark + GFM (tables, strikethrough) + footnotes. Task lists are GFM checkboxes. */
export const markdownEngine = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: false,
  breaks: false,
}).use(markdownItFootnote);
