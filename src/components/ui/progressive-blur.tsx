import { blur } from "@/constants/tokens";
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
  /** Blur radius at the edge, in points. */
  strength?: number;
  /**
   * Points it takes to reach full strength; the rest is even.
   * Defaults to `height`, so it grows all the way to the edge.
   */
  ramp?: number;
  /** Background the content fades into. Leave it out to only blur. */
  color?: ColorValue;
};

/**
 * Dissolves content that scrolls behind something floating at the top or bottom
 * of a screen into the background, with a light blur on the way: the look of the
 * system's soft scroll edge effect. That one needs iOS 26, and draws nothing in
 * some versions of iOS 27.
 *
 * Let it start well before the floating thing, and reach full strength behind
 * it. Pins itself to that edge of its parent, over whatever is rendered before
 * it, and never takes touches.
 *
 * ```tsx
 * <ScrollView />
 * <ProgressiveBlur edge="bottom" height={96} ramp={64} color={color.background} />
 * <FloatingBar />
 * ```
 *
 * In a SwiftUI tree, put it straight into an `RNHostView` in a frame of the
 * same height.
 */
export function ProgressiveBlur({
  edge,
  height,
  strength = blur.strength,
  ramp,
  color,
}: ProgressiveBlurProps) {
  return (
    <ProgressiveBlurView
      edge={edge}
      radius={strength}
      ramp={ramp}
      color={color}
      pointerEvents="none"
      style={{ position: "absolute", left: 0, right: 0, [edge]: 0, height }}
    />
  );
}
