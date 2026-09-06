import { createContext, useContext } from "react";

export type MarkdownHandlers = {
  onLinkPress?: (url: string) => void;
  onTaskPress?: (event: {
    index: number;
    checked: boolean;
    text: string;
  }) => void;
};

export type MarkdownRenderValue = MarkdownHandlers & {
  /** Native range selection, copy, look up, and share on markdown text. */
  selectable: boolean;
};

const MarkdownRenderContext = createContext<MarkdownRenderValue>({
  selectable: false,
});

export const MarkdownRenderProvider = MarkdownRenderContext.Provider;

export function useMarkdownRender(): MarkdownRenderValue {
  return useContext(MarkdownRenderContext);
}
