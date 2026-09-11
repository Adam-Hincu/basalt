import {
  parse,
  type MarkdownDocument,
  type MarkdownFlags,
  type MarkdownFlavor,
} from "@/api/markdown";
import { color, flexLeading, space } from "@/constants/tokens";
import { Host, LazyVStack, VStack } from "@expo/ui/swift-ui";
import { useMemo, type ComponentProps } from "react";
import {
  MarkdownBlocks,
  type MarkdownBlockChrome,
} from "./MarkdownBlocks";
import {
  MarkdownRenderProvider,
  type MarkdownHandlers,
} from "./context";

type StackModifiers = NonNullable<ComponentProps<typeof VStack>["modifiers"]>;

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
  /** Extra stack modifiers after `flexLeading`. */
  modifiers?: StackModifiers;
  /**
   * Wraps each top-level block in a view. Nested lists/quotes are not wrapped,
   * so Expo `Text` children stay strings / direct `Text` nodes.
   */
  blockChrome?: MarkdownBlockChrome;
};

export function Markdown({
  source,
  document,
  flavor,
  flags,
  hosted = true,
  lazy = false,
  modifiers,
  blockChrome,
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
      <Stack
        alignment="leading"
        spacing={space.md}
        modifiers={[flexLeading, ...(modifiers ?? [])]}
      >
        <MarkdownBlocks
          key={resolved.source}
          blocks={resolved.tree.children}
          windowed={lazy}
          blockChrome={blockChrome}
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
