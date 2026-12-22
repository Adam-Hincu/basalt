import { parse, type MarkdownDocument } from "@/api/markdown";
import { flexLeading, fontStyle, space } from "@/constants/tokens";
import { LazyVStack, VStack } from "@expo/ui/swift-ui";
import { useMemo } from "react";

import { MarkdownBlocks } from "./MarkdownBlocks";
import { MarkdownRenderProvider, type MarkdownHandlers } from "./context";
import { useChunks } from "./use-chunks";

export type MarkdownProps = MarkdownHandlers & {
  source: string;
};

/** Opening a note or chat again does not parse it again. Oldest out first. */
const parsed = new Map<string, MarkdownDocument>();
const MAX_PARSED = 24;

function parseOnce(source: string) {
  const existing = parsed.get(source);
  if (existing) return existing;
  const document = parse(source);
  if (parsed.size >= MAX_PARSED) {
    const [oldest] = parsed.keys();
    parsed.delete(oldest);
  }
  parsed.set(source, document);
  return document;
}

/** Everything starts from these; a block only adds what differs. */
const root = [flexLeading, fontStyle("body")];
const chunk = [flexLeading];

/**
 * Renders Markdown inside an Expo UI `Host`.
 *
 * A SwiftUI view costs the main thread time to create, and long text has
 * hundreds. So blocks come in chunks: the first ones at once, the rest a few at
 * a time in between frames, below what is on screen. SwiftUI then lays a chunk
 * out when it scrolls near.
 *
 * To keep it fast, give a block as few views and modifiers as it needs, and
 * make modifiers that never change constants outside the component.
 */
export function Markdown({
  source,
  onLinkPress,
  onTaskPress,
}: MarkdownProps) {
  const document = parseOnce(source);
  const { chunks, total } = useChunks(document.tree.children);
  const handlers = useMemo(
    () => ({ onLinkPress, onTaskPress }),
    [onLinkPress, onTaskPress],
  );
  const Stack = total > 1 ? LazyVStack : VStack;

  return (
    <MarkdownRenderProvider value={handlers}>
      <Stack alignment="leading" spacing={space.md} modifiers={root}>
        {chunks.map((blocks, index) => (
          <VStack
            key={index}
            alignment="leading"
            spacing={space.md}
            modifiers={chunk}
          >
            <MarkdownBlocks blocks={blocks} />
          </VStack>
        ))}
      </Stack>
    </MarkdownRenderProvider>
  );
}
