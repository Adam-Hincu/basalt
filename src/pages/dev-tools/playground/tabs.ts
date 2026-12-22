import { createContext, use } from "react";

export const PLAYGROUND_TABS = ["ask", "notes", "drafts"] as const;

export type PlaygroundTab = (typeof PLAYGROUND_TABS)[number];

type PlaygroundTabState = {
  tab: PlaygroundTab;
  setTab: (tab: PlaygroundTab) => void;
};

/** Shared by the sidebar, which lives in the layout, and the screen's tabs. */
export const PlaygroundTabContext = createContext<PlaygroundTabState>({
  tab: "ask",
  setTab: () => {},
});

export function usePlaygroundTab() {
  return use(PlaygroundTabContext);
}
