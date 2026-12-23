import { tabBar } from "@/constants/tokens";
import { useVerticalBarEdgeIOS } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Room the floating tab bar takes at the bottom of a tab's screen. Screens run
 * underneath it, so their last content has to end above it. None where the tabs
 * are in a vertical bar instead.
 */
export function useTabBarInset() {
  const { bottom } = useSafeAreaInsets();
  const vertical = useVerticalBarEdgeIOS() !== null;
  const paddingBottom = Math.max(
    tabBar.minPaddingBottom,
    bottom - tabBar.bottomOverlap,
  );
  const height = vertical
    ? bottom
    : tabBar.paddingTop + tabBar.pillHeight + paddingBottom;

  return {
    /** From the bottom edge of the screen to the top of the bar. */
    height,
    /** The same, for SwiftUI content that already clears the home indicator. */
    aboveSafeArea: height - bottom,
    paddingBottom,
  };
}
