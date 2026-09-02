import { createContext, useContext } from "react";

export type MarkdownHandlers = {
  onLinkPress?: (url: string) => void;
  onTaskPress?: (event: {
    index: number;
    checked: boolean;
    text: string;
  }) => void;
  onImagePress?: (url: string) => void;
};

const MarkdownRenderContext = createContext<MarkdownHandlers>({});

export const MarkdownRenderProvider = MarkdownRenderContext.Provider;

export function useMarkdownRender(): MarkdownHandlers {
  return useContext(MarkdownRenderContext);
}
