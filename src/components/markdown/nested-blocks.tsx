import type { MarkdownBlock } from "@/api/markdown";
import { createContext, useContext, type ComponentType, type ReactNode } from "react";

type BlocksView = ComponentType<{ blocks: readonly MarkdownBlock[] }>;

const NestedBlocksContext = createContext<BlocksView | null>(null);

export function NestedBlocksProvider({
  render,
  children,
}: {
  render: BlocksView;
  children: ReactNode;
}) {
  return (
    <NestedBlocksContext.Provider value={render}>
      {children}
    </NestedBlocksContext.Provider>
  );
}

export function NestedMarkdownBlocks({
  blocks,
}: {
  blocks: readonly MarkdownBlock[];
}) {
  const Render = useContext(NestedBlocksContext);
  if (!Render) return null;
  return <Render blocks={blocks} />;
}
