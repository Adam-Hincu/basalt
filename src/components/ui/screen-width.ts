import { createContext, use } from "react";
import { useWindowDimensions } from "react-native";

/** Width of the screen beside the sidebar. Null where it fills the window. */
export const ScreenWidthContext = createContext<number | null>(null);

/** Width a screen has, which is less than the window's beside a sidebar. */
export function useScreenWidth() {
  const window = useWindowDimensions();
  return use(ScreenWidthContext) ?? window.width;
}
