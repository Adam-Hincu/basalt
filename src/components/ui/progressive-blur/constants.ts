import type { BlurTint } from "expo-blur";

import { color, space, type Space } from "@/constants/tokens";

/** Distance from the far edge where intensity begins falling off. */
export const fadeLength = space.xxxl * 2;

/** Tight inset so the last mask stop does not sit exactly on the bound. */
export const fadeEndInset = space.xxs;

export const defaultIntensity = 100;
export const defaultLayers = 4;
export const minLayers = 1;
export const maxLayers = 4;

export const defaultTint: BlurTint = "systemUltraThinMaterial";
export const defaultOverlayColor = color.groupedBackground;

/** Paint layer bounds instead of blurring. */
export const debugMode = false;

export const debugLayerColors = [
  color.destructive,
  color.warning,
  color.success,
  color.tint,
] as const;

/** Mask luminance — not a painted UI color. */
export const maskOpaque = "#000000";
export const maskTransparent = "transparent";
export const maskSoft = "rgba(0, 0, 0, 0.52)";

/** Overlay luminance — a slight wash over the blur, not a painted UI color. */
export const overlayPeak = "rgba(0, 0, 0, 0.12)";
export const overlayMid = "rgba(0, 0, 0, 0.04)";

export const fadeEndRatio = 0.08;
/** Inner-edge fade of each stepped layer, as a share of that layer’s height. */
export const layerSoftEndRatio = 0.8;

/**
 * Extent that covers a safe-area inset plus extra fade beyond it.
 * Same recipe as the source home page: `insets.top + space.xxxl`.
 */
export function progressiveBlurExtent(
  inset: number,
  extra: Space = "xxxl",
): number {
  return inset + space[extra];
}
