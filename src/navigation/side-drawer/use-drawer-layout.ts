import { drawer } from "@/constants/tokens";
import { useWindowDimensions } from "react-native";
import {
  ReservedRegionsProvider,
  useReservedRegions,
} from "react-native-reserved-regions";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Goes around a `SideDrawer`, over the whole window. */
export const DisplayRegions = ReservedRegionsProvider;

/**
 * Where the panel and the screen go. In a narrow window, which is every iPhone
 * but an open iPhone Duo, the panel waits behind the screen. In a wide one it is
 * docked beside it, and on a display folded like a book each has its own half.
 */
export function useDrawerLayout() {
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const regions = useReservedRegions();

  if (window.width < drawer.dockedFrom) {
    // A closed iPhone Duo has its camera and status bar down one side.
    const width = Math.min(
      Math.round(window.width * drawer.width),
      window.width - insets.right,
    );
    return {
      docked: false,
      panelWidth: width,
      screenLeft: 0,
      screenWidth: window.width,
      // Its bar's buttons stay at the edge of the display, over what is left of
      // the screen there. Only the background goes with them.
      screenFade: insets.right > 0 ? 1 : drawer.fade,
    };
  }

  const fold = regions.find(
    ({ kind, frame }) =>
      kind === "division" &&
      frame.height > frame.width &&
      frame.x > 0 &&
      frame.x + frame.width < window.width,
  );
  const panelWidth = fold
    ? fold.frame.x
    : Math.min(
        drawer.dockedWidth,
        Math.round(window.width * drawer.dockedShare),
      );
  const screenLeft = panelWidth + (fold ? fold.frame.width : 0);
  return {
    docked: true,
    panelWidth,
    screenLeft,
    screenWidth: window.width - screenLeft,
    screenFade: drawer.fade,
  };
}
