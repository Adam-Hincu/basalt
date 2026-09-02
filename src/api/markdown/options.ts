import type {
  MarkdownFlags,
  MarkdownFlavor,
  MarkdownParseOptions,
  ResolvedMarkdownFlags,
} from "./types";

/** Defaults match `EnrichedMarkdownText` / MD4C flags in 1.0.2. */
export const defaultMarkdownFlags: ResolvedMarkdownFlags = {
  underline: false,
  superscript: false,
  subscript: false,
  latexMath: true,
  highlight: false,
  hardSoftBreaks: false,
  preserveBlankLines: false,
};

export function resolveMarkdownOptions(options: MarkdownParseOptions = {}): {
  flavor: MarkdownFlavor;
  flags: ResolvedMarkdownFlags;
} {
  const flavor: MarkdownFlavor = options.flavor === "github" ? "github" : "commonmark";
  const input = options.flags ?? {};
  return {
    flavor,
    flags: {
      underline: input.underline === true,
      superscript: input.superscript === true,
      subscript: input.subscript === true,
      latexMath: input.latexMath !== false,
      highlight: input.highlight === true,
      hardSoftBreaks: input.hardSoftBreaks === true,
      preserveBlankLines: input.preserveBlankLines === true,
    },
  };
}

export function flagsForEnrichedMarkdown(
  flags: ResolvedMarkdownFlags,
): MarkdownFlags {
  const next: MarkdownFlags = {
    underline: flags.underline,
    superscript: flags.superscript,
    subscript: flags.subscript,
    latexMath: flags.latexMath,
    highlight: flags.highlight,
    hardSoftBreaks: flags.hardSoftBreaks,
  };
  if (flags.preserveBlankLines) {
    next.preserveBlankLines = true;
  }
  return next;
}
