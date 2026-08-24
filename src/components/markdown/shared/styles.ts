import {
  clipCapsule,
  color,
  fg,
  fontStyle,
  space,
  wrapText,
  type FontWeight,
  type TextStyleName,
} from "@/constants/tokens";
import type { HeadingDepth } from "../ast";
import { frame, textSelection, tint } from "@expo/ui/swift-ui/modifiers";

/**
 * Markdown API styles — baked into components so callers only pass `source`.
 * Inline markdown links pick up `mdLinkTint` via the SwiftUI tint environment.
 */

/** Brand tint for markdown and `Link` accents. */
export const mdLinkTint = tint(color.tint);

export const mdParagraph = [
  fontStyle("body"),
  ...wrapText,
  textSelection(true),
] as const;

const headingStyle: Record<
  HeadingDepth,
  { textStyle: TextStyleName; weight: FontWeight }
> = {
  1: { textStyle: "largeTitle", weight: "bold" },
  2: { textStyle: "title", weight: "bold" },
  3: { textStyle: "title2", weight: "semibold" },
  4: { textStyle: "title3", weight: "semibold" },
  5: { textStyle: "headline", weight: "semibold" },
  6: { textStyle: "subheadline", weight: "medium" },
};

export function mdHeading(depth: HeadingDepth) {
  const { textStyle, weight } = headingStyle[depth];
  return [fontStyle(textStyle, { weight }), textSelection(true)] as const;
}

export const mdFootnote = [
  fontStyle("footnote"),
  fg.secondary,
  ...wrapText,
  textSelection(true),
] as const;

export const mdCaption = [fontStyle("caption"), fg.secondary] as const;

export const mdCodeSpan = [
  fontStyle("callout", { design: "monospaced" }),
  fg.secondary,
] as const;

export const mdLink = [fontStyle("body"), fg.tint] as const;

export const mdQuoteRail = [
  frame({ width: space.xs }),
  fg.tint,
  clipCapsule(),
] as const;
