import { animation, Animation } from "@expo/ui/swift-ui/modifiers";
import { useRef } from "react";

/**
 * Shared list layout animation for catalog changes: add, delete, pin/unpin,
 * and reorder. Scroll pagination is excluded — drive the epoch from the full
 * item set, not the visible window.
 *
 * Keep this on `List` / `List.ForEach` only — never on a `Host` that uses
 * `useViewportSizeMeasurement`. Animating that layout runs Auto Layout from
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

/** Ordered row identity — pinned first, then newest, matching the catalog. */
export function listLayoutSignature(items: readonly ListLayoutItem[]): string {
  return items.map((item) => `${item.id}:${item.pinned ? "1" : "0"}`).join("|");
}

/**
 * Bumps when the catalog changes. Skips the first snapshot so mount does
 * not animate in from a loading spinner or empty → list swap.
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
