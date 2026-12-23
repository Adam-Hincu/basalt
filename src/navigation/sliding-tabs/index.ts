/**
 * The tab bar under a note: its chat, and the note itself.
 *
 * To use it, render `<SlidingTabs tabs={...} />` from a layout, and end each
 * tab's content above the bar with `useTabBarInset()`.
 */
export { SlidingTabs, type SlidingTab } from "./sliding-tabs";
export { useSurroundingTabs } from "./tabs-context";
export { useTabBarInset } from "./use-tab-bar-inset";
