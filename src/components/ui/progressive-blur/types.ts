import type { BlurTint } from "expo-blur";
import type { ColorValue, StyleProp, ViewStyle } from "react-native";

export type ProgressiveBlurEdge = "top" | "bottom";

export type ProgressiveBlurGradient = readonly [
  ColorValue,
  ColorValue,
  ColorValue,
];

export type ProgressiveBlurProps = {
  /** Total backdrop height in points, including the fade. */
  height: number;
  /** Distance from the strongest edge where blur begins fading. */
  fadeStart?: number;
  /** Edge where blur is strongest. Absolute overlays pin to this edge. */
  edge?: ProgressiveBlurEdge;
  /** Native blur strength from 1 to 100. */
  intensity?: number;
  /** Layer count (1–4) used to approximate variable blur. */
  layers?: number;
  /** Expo blur material. Defaults to the adaptive system ultra-thin material. */
  tint?: BlurTint;
  /**
   * Custom gradient drawn over the blur. When omitted, a native background
   * color fade matching `overlayColor` is applied. Pass `null` to disable.
   */
  overlayColors?: ProgressiveBlurGradient | null;
  /** Semantic fill the fade blends into. Defaults to grouped background. */
  overlayColor?: ColorValue;
  /** Absolute pins to `edge`; relative participates in layout. */
  position?: "absolute" | "relative";
  style?: StyleProp<ViewStyle>;
};
