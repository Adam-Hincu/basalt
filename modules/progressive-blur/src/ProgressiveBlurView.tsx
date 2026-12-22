import { requireNativeView } from "expo";

import type { ProgressiveBlurProps } from "./ProgressiveBlur.types";

const NativeProgressiveBlur =
  requireNativeView<ProgressiveBlurProps>("ProgressiveBlur");

/**
 * Blurs whatever is behind it: most at `edge`, not at all at the opposite one.
 * Never takes touches.
 */
export function ProgressiveBlur(props: ProgressiveBlurProps) {
  return <NativeProgressiveBlur pointerEvents="none" {...props} />;
}
