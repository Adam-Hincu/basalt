import type {
  MarkdownFlags,
  MarkdownFlavor,
  MarkdownParseOptions,
  ResolvedMarkdownFlags,
} from "./types";

export const defaultMarkdownFlags: ResolvedMarkdownFlags = {
  highlight: true,
  spoiler: true,
  hardSoftBreaks: false,
};

export function resolveMarkdownOptions(options: MarkdownParseOptions = {}): {
  flavor: MarkdownFlavor;
  flags: ResolvedMarkdownFlags;
} {
  const flavor: MarkdownFlavor = options.flavor === "commonmark" ? "commonmark" : "github";
  const input = options.flags ?? {};
  return {
    flavor,
    flags: {
      highlight: input.highlight !== false,
      spoiler: input.spoiler !== false,
      hardSoftBreaks: input.hardSoftBreaks === true,
    },
  };
}
