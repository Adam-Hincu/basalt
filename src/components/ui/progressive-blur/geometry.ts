import { space } from "@/constants/tokens";

import {
  fadeEndInset,
  fadeEndRatio,
  fadeLength,
  layerSoftEndRatio,
  maskOpaque,
  maskSoft,
  maskTransparent,
  maxLayers,
  minLayers,
} from "./constants";
import type {
  ProgressiveBlurEdge,
  ProgressiveBlurGradient,
} from "./types";

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

export function reverseGradient(
  colors: ProgressiveBlurGradient,
): ProgressiveBlurGradient {
  return [colors[2], colors[1], colors[0]];
}

export function overlayMask(
  edge: ProgressiveBlurEdge,
  overlayStart: number,
) {
  return {
    colors:
      edge === "top"
        ? ([maskOpaque, maskOpaque, maskTransparent] as const)
        : ([maskTransparent, maskOpaque, maskOpaque] as const),
    locations:
      edge === "top"
        ? ([0, overlayStart, 1] as const)
        : ([0, 1 - overlayStart, 1] as const),
  };
}

export function resolveProgressiveBlur({
  height,
  fadeStart,
  edge,
  intensity,
  layers,
}: {
  height: number;
  fadeStart: number | undefined;
  edge: ProgressiveBlurEdge;
  intensity: number;
  layers: number;
}) {
  const layerCount = clamp(Math.round(layers), minLayers, maxLayers);
  const resolvedIntensity = clamp(intensity, 1, 100);
  const layerIntensity = resolvedIntensity / layerCount;
  const safeHeight = Math.max(height, 1);
  const resolvedFadeStart = clamp(
    fadeStart ?? height - fadeLength,
    0,
    safeHeight,
  );
  const fadeDistance = Math.max(safeHeight - resolvedFadeStart, 0);
  const fadeEnd = Math.max(
    resolvedFadeStart,
    safeHeight - Math.min(fadeEndInset, fadeDistance * fadeEndRatio),
  );
  const overlayStart = resolvedFadeStart / safeHeight;
  const overlayLocations =
    edge === "top"
      ? ([0, overlayStart, 1] as const)
      : ([0, 1 - overlayStart, 1] as const);
  const step = Math.max(space.sm, fadeDistance / (layerCount + 1));

  const layersLayout = Array.from({ length: layerCount }, (_, index) => {
    const inset = Math.min(index * step, fadeDistance);
    const layerHeight = Math.max(safeHeight - inset, 1);

    return {
      height: layerHeight,
      colors: layerMaskColors(edge),
      locations: layerMaskLocations(edge),
    };
  });

  return {
    fadeDistance,
    layerIntensity,
    overlayStart,
    overlayLocations,
    resolvedIntensity,
    layers: layersLayout,
  };
}

function layerMaskColors(edge: ProgressiveBlurEdge) {
  return edge === "top"
    ? ([maskOpaque, maskSoft, maskTransparent] as const)
    : ([maskTransparent, maskSoft, maskOpaque] as const);
}

function layerMaskLocations(edge: ProgressiveBlurEdge) {
  return edge === "top"
    ? ([0, layerSoftEndRatio, 1] as const)
    : ([0, 1 - layerSoftEndRatio, 1] as const);
}
