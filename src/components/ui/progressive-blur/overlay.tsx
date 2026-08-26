import MaskedView from "@react-native-masked-view/masked-view";
import { LinearGradient } from "expo-linear-gradient";
import { StyleSheet, View, type ColorValue } from "react-native";

import { overlayMask } from "./geometry";
import type { ProgressiveBlurEdge } from "./types";

type BackgroundBlendOverlayProps = {
  edge: ProgressiveBlurEdge;
  overlayStart: number;
  overlayColor: ColorValue;
};

/** Fades a semantic PlatformColor over the blur so appearance stays grouped. */
export function BackgroundBlendOverlay({
  edge,
  overlayStart,
  overlayColor,
}: BackgroundBlendOverlayProps) {
  const mask = overlayMask(edge, overlayStart);

  return (
    <MaskedView
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      maskElement={
        <LinearGradient
          colors={mask.colors}
          locations={mask.locations}
          style={StyleSheet.absoluteFill}
        />
      }
    >
      <View
        style={[StyleSheet.absoluteFill, { backgroundColor: overlayColor }]}
      />
    </MaskedView>
  );
}
