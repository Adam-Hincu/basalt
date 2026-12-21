import type { ColorValue, ViewProps } from "react-native";

export type ProgressiveBlurProps = ViewProps & {
  /** Color the content fades into toward the bottom. Use the screen's background. */
  tint: ColorValue;
};
