/**
 * Saved for later: a finished tab bar that no screen uses yet. The app runs on
 * the sidebar in `src/app/(drawer)/_layout.tsx`.
 *
 * To use it, render `<SlidingTabs tabs={...} />` from a layout, and end each
 * tab's content above the bar with `useTabBarInset()`. It also needs
 * `modules/progressive-blur` and the `tabBar` tokens.
 */
export { SlidingTabs, type SlidingTab } from "./sliding-tabs";
export { useTabBarInset } from "./use-tab-bar-inset";
