import MaskedView from "@react-native-masked-view/masked-view";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import {
  debugLayerColors,
  debugMode,
  defaultIntensity,
  defaultLayers,
  defaultOverlayColor,
  defaultTint,
} from "./constants";
import { resolveProgressiveBlur, reverseGradient } from "./geometry";
import { BackgroundBlendOverlay } from "./overlay";
import type { ProgressiveBlurProps } from "./types";

/**
 * Progressive backdrop blur. Render after the content it should sample.
 *
 * @example
 * <View style={{ flex: 1 }}>
 *   <ScrollView>{children}</ScrollView>
 *   <ProgressiveBlur edge="top" height={progressiveBlurExtent(insets.top)} />
 * </View>
 */
export const ProgressiveBlur = memo(function ProgressiveBlur({
  height,
  fadeStart,
  edge = "top",
  intensity = defaultIntensity,
  layers = defaultLayers,
  tint = defaultTint,
  overlayColors,
  overlayColor = defaultOverlayColor,
  position = "absolute",
  style,
}: ProgressiveBlurProps) {
  const layout = resolveProgressiveBlur({
    height,
    fadeStart,
    edge,
    intensity,
    layers,
  });
  const customOverlayGradient =
    edge === "top"
      ? overlayColors
      : overlayColors
        ? reverseGradient(overlayColors)
        : null;
  const useThemeOverlay = overlayColors === undefined;
  const pinStyle =
    position === "absolute"
      ? edge === "top"
        ? styles.pinTop
        : styles.pinBottom
      : undefined;

  return (
    <View
      pointerEvents="none"
      style={[pinStyle, { height }, style]}
    >
      {debugMode
        ? layout.layers.map((layer, index) => (
            <View
              key={index}
              pointerEvents="none"
              style={[
                styles.layer,
                {
                  height: layer.height,
                  backgroundColor: debugLayerColors[index],
                },
                edge === "top" ? styles.layerTop : styles.layerBottom,
              ]}
            />
          ))
        : layout.fadeDistance === 0 ? (
            <BlurView
              intensity={layout.resolvedIntensity}
              tint={tint}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            layout.layers.map((layer, index) => (
              <MaskedView
                key={index}
                pointerEvents="none"
                style={[
                  styles.layer,
                  { height: layer.height },
                  edge === "top" ? styles.layerTop : styles.layerBottom,
                ]}
                maskElement={
                  <LinearGradient
                    colors={layer.colors}
                    locations={layer.locations}
                    style={StyleSheet.absoluteFill}
                  />
                }
              >
                <BlurView
                  intensity={layout.layerIntensity}
                  tint={tint}
                  style={StyleSheet.absoluteFill}
                />
              </MaskedView>
            ))
          )}

      {debugMode ? null : customOverlayGradient ? (
        <LinearGradient
          colors={customOverlayGradient}
          locations={layout.overlayLocations}
          style={StyleSheet.absoluteFill}
        />
      ) : useThemeOverlay ? (
        <BackgroundBlendOverlay
          edge={edge}
          overlayStart={layout.overlayStart}
          overlayColor={overlayColor}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  pinTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  pinBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
  },
  layer: {
    position: "absolute",
    left: 0,
    right: 0,
  },
  layerTop: {
    top: 0,
  },
  layerBottom: {
    bottom: 0,
  },
});
