import {
  createModifier,
  createModifierWithEventListener,
} from "@expo/ui/swift-ui/modifiers";

/** Marks the view a sheet grows out of. iOS 18+; no effect before. */
export const zoomTransitionSource = (scope: string) =>
  createModifier("zoomTransitionSource", { scope });

/** Makes a sheet grow out of its source. Goes on the sheet's content. */
export const zoomTransition = (scope: string) =>
  createModifier("zoomTransition", { scope });

/** Closes the keyboard on a tap, without blocking the view's own gestures. */
export const dismissKeyboardOnTap = () =>
  createModifier("dismissKeyboardOnTap");

/**
 * Scrolls a `ScrollView` to its end each time `trigger` changes. `onAwayChange`
 * reports whether the end is more than `threshold` points away. iOS 18+; no
 * effect before.
 */
export const scrollToEnd = ({
  trigger,
  threshold,
  onAwayChange,
}: {
  trigger: number;
  threshold: number;
  onAwayChange: (away: boolean) => void;
}) =>
  createModifierWithEventListener(
    "scrollToEnd",
    (event: { away: boolean }) => onAwayChange(event.away),
    { trigger, threshold },
  );
