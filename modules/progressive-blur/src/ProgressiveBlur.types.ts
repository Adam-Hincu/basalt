import type { ColorValue, ViewProps } from "react-native";

export type ProgressiveBlurViewProps = ViewProps & {
  /** Edge where the blur is strongest. It is gone at the opposite one. */
  edge: "top" | "bottom";
  /** Color the content fades into toward `edge`: the screen's background. */
  color: ColorValue;
};
