import { createContext, use } from "react";

import type { TabBarItem } from "./tab-bar";

type TabsContextValue = {
  items: readonly TabBarItem[];
  index: number;
  activate: (index: number) => void;
};

/** Null without tabs, or while their bar is hidden. */
export const TabsContext = createContext<TabsContextValue | null>(null);

/**
 * The tabs around this screen, for its navigation bar. Where the system stands
 * the bars on end, along the side of an iPhone Duo, the tabs go in there and the
 * bar at the bottom makes room.
 */
export function useSurroundingTabs() {
  return use(TabsContext);
}
