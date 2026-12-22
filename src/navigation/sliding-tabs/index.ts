/**
 * Saved for later: a finished tab bar. Only the playground in Development
 * Tools uses it so far, on its parts and without routes. The app runs on
 * the sidebar in `src/app/(drawer)/_layout.tsx`.
 *
 * To use it, render `<SlidingTabs tabs={...} />` from a layout, and end each
 * tab's content above the bar with `useTabBarInset()`. It also needs
 * `modules/progressive-blur` and the `tabBar` tokens.
 */
export { SlidingTabs, type SlidingTab } from "./sliding-tabs";
export { TabBar, type TabBarItem } from "./tab-bar";
export { TabPage } from "./tab-page";
export { useTabMotion } from "./use-tab-motion";
export { useTabBarInset } from "./use-tab-bar-inset";
