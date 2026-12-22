import type { ColorValue, ViewProps } from "react-native";

export type ProgressiveBlurProps = ViewProps & {
  /** Color the content fades into toward the strong edge. Use the screen's background. */
  tint: ColorValue;
  /** Edge where the blur is strongest. Defaults to `bottom`. */
  edge?: "top" | "bottom";
};
