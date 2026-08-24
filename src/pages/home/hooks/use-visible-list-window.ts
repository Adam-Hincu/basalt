import { useCallback, useState } from "react";

/**
 * Caps how many React rows exist at once.
 *
 * Expo UI `List` matches SwiftUI List, but is not lazy on the JS side yet:
 * React still creates every child up front
 * (https://docs.expo.dev/versions/latest/sdk/ui/swift-ui/list/).
 * Apple's List loads rows on demand
 * (https://developer.apple.com/documentation/swiftui/displaying-data-in-lists);
 * `onAppear` on the last mounted row reveals the next page, which is the
 * Expo-supported way to keep mount cost to a screenful.
 */
export function useVisibleListWindow<T>(
  items: readonly T[],
  pageSize: number,
): {
  visibleItems: readonly T[];
  hasMore: boolean;
  revealMore: () => void;
} {
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const visibleItems = items.slice(0, Math.min(visibleCount, items.length));
  const hasMore = visibleItems.length < items.length;

  const revealMore = useCallback(() => {
    setVisibleCount((current) => current + pageSize);
  }, [pageSize]);

  return { visibleItems, hasMore, revealMore };
}
