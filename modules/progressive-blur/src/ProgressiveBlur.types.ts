import type { ColorValue, ViewProps } from "react-native";

export type ProgressiveBlurViewProps = ViewProps & {
  /** Edge where the blur is strongest. It is gone at the opposite one. */
  edge: "top" | "bottom";
  /** Blur radius at `edge`, in points. */
  radius: number;
  /** Points it takes to reach that radius. Defaults to the whole height. */
  ramp?: number;
  /** Color that fades in toward `edge`: the screen's background. */
  color?: ColorValue;
};
