import { createContext, use, type RefObject } from "react";
import type { GestureType } from "react-native-gesture-handler";

export type SideDrawerContextValue = {
  isOpen: boolean;
  /** The panel stays beside the screen: there is nothing to open or close. */
  docked: boolean;
  open: () => void;
  close: () => void;
  /**
   * The drag that opens and closes it. A sideways gesture inside the screen
   * passes this to `blocksExternalGesture` to come first.
   */
  dragRef: RefObject<GestureType | undefined>;
};

export const SideDrawerContext = createContext<SideDrawerContextValue | null>(
  null,
);

/** The drawer around this screen. */
export function useSideDrawer() {
  const drawer = use(SideDrawerContext);
  if (!drawer) {
    throw new Error("useSideDrawer needs a SideDrawer above it");
  }
  return drawer;
}
