import {
  parse,
  type MarkdownDocument,
  type MarkdownFlags,
  type MarkdownFlavor,
} from "@/api/markdown";
import { color, flexLeading, selectable, space } from "@/constants/tokens";
import { Host, LazyVStack, VStack } from "@expo/ui/swift-ui";
import { useMemo } from "react";
import { MarkdownBlocks } from "./MarkdownBlocks";
import {
  MarkdownRenderProvider,
  type MarkdownHandlers,
} from "./context";

export type MarkdownProps = MarkdownHandlers & {
  /** Raw markdown. Ignored when `document` is passed. */
  source?: string;
  /** Pre-parsed document from `parse()`. */
  document?: MarkdownDocument;
  flavor?: MarkdownFlavor;
  flags?: MarkdownFlags;
  /**
   * Wrap in a SwiftUI `Host`. Default true so the tree can sit on any RN page.
   * Pass false when already inside a `Host`.
   */
  hosted?: boolean;
  /** `LazyVStack` plus sequential top-level block pages. */
  lazy?: boolean;
};

export function Markdown({
  source,
  document,
  flavor,
  flags,
  hosted = true,
  lazy = false,
  onLinkPress,
  onTaskPress,
}: MarkdownProps) {
  const resolved = useMemo(() => {
    if (document) return document;
    return parse(source ?? "", { flavor, flags });
  }, [document, source, flavor, flags]);

  const handlers = useMemo(
    () => ({ onLinkPress, onTaskPress }),
    [onLinkPress, onTaskPress],
  );

  const Stack = lazy ? LazyVStack : VStack;

  const body = (
    <MarkdownRenderProvider value={handlers}>
      <Stack alignment="leading" spacing={space.md} modifiers={[flexLeading, selectable]}>
        <MarkdownBlocks
          key={resolved.source}
          blocks={resolved.tree.children}
          windowed={lazy}
        />
      </Stack>
    </MarkdownRenderProvider>
  );

  if (!hosted) return body;

  return (
    <Host
      matchContents={{ vertical: true }}
      seedColor={color.tint}
      style={{ alignSelf: "stretch" }}
    >
      {body}
    </Host>
  );
}
