import { createModifier } from "@expo/ui/swift-ui/modifiers";

/** Marks the view a sheet grows out of. iOS 18+; no effect before. */
export const zoomTransitionSource = (scope: string) =>
  createModifier("zoomTransitionSource", { scope });

/** Makes a sheet grow out of its source. Goes on the sheet's content. */
export const zoomTransition = (scope: string) =>
  createModifier("zoomTransition", { scope });
