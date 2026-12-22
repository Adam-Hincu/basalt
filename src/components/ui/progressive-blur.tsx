import type { ColorValue } from "react-native";

import {
  ProgressiveBlurView,
  type ProgressiveBlurViewProps,
} from "../../../modules/progressive-blur";

export type ProgressiveBlurProps = {
  /** Edge of the parent it sits on, where the blur is strongest. */
  edge: ProgressiveBlurViewProps["edge"];
  /** How far it reaches from that edge, in points. */
  height: number;
  /** The background the content fades into. */
  color: ColorValue;
};

/**
 * Blurs and fades content that scrolls behind something floating at the top or
 * bottom of a screen. Pins itself to that edge of its parent, over whatever is
 * rendered before it, and never takes touches.
 *
 * ```tsx
 * <ScrollView />
 * <ProgressiveBlur edge="bottom" height={96} color={color.background} />
 * <FloatingBar />
 * ```
 */
export function ProgressiveBlur({ edge, height, color }: ProgressiveBlurProps) {
  return (
    <ProgressiveBlurView
      edge={edge}
      color={color}
      pointerEvents="none"
      style={{ position: "absolute", left: 0, right: 0, [edge]: 0, height }}
    />
  );
}
