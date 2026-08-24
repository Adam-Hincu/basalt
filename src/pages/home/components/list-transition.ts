import { animation, Animation } from "@expo/ui/swift-ui/modifiers";
import { useRef } from "react";

/**
 * Shared list layout animation for any row insert, removal, reorder, or
 * section change (pin/unpin, pagination, new recording, delete, refresh).
 *
 * Keep this on `List` / `List.ForEach` only — never on the home `Host`
 * (`useViewportSizeMeasurement`). Animating that layout runs Auto Layout from
 * SwiftUI's async render thread.
 */
export const listLayoutAnimation = Animation.spring({
  response: 0.35,
  dampingFraction: 0.9,
});

export function listLayoutAnimationModifier(epoch: number) {
  return animation(listLayoutAnimation, epoch);
}

type ListLayoutItem = {
  id: string;
  pinned: boolean;
};

/** Ordered row identity — pinned first, then newest, matching `visibleItems`. */
export function listLayoutSignature(items: readonly ListLayoutItem[]): string {
  return items.map((note) => `${note.id}:${note.pinned ? "1" : "0"}`).join("|");
}

/**
 * Bumps when rendered rows change. Skips the first snapshot so mount does not
 * animate in from a loading spinner or empty → list swap.
 */
export function useListLayoutEpoch(items: readonly ListLayoutItem[]): number {
  const signature = listLayoutSignature(items);
  const previous = useRef<string | null>(null);
  const epoch = useRef(0);

  if (previous.current === null) {
    previous.current = signature;
    return epoch.current;
  }

  if (previous.current !== signature) {
    previous.current = signature;
    epoch.current += 1;
  }

  return epoch.current;
}
