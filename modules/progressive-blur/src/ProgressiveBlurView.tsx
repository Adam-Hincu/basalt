import { requireNativeView } from "expo";

import type { ProgressiveBlurViewProps } from "./ProgressiveBlur.types";

/** The bare native view. Screens use `@/components/ui/progressive-blur`. */
export const ProgressiveBlurView =
  requireNativeView<ProgressiveBlurViewProps>("ProgressiveBlur");
