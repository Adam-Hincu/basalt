import { requireNativeView } from "expo";

import type { ProgressiveBlurProps } from "./ProgressiveBlur.types";

const NativeProgressiveBlur =
  requireNativeView<ProgressiveBlurProps>("ProgressiveBlur");

/**
 * Blurs whatever is behind it: not at all at its top edge, most at its bottom
 * edge. Never takes touches.
 */
export function ProgressiveBlur(props: ProgressiveBlurProps) {
  return <NativeProgressiveBlur pointerEvents="none" {...props} />;
}
