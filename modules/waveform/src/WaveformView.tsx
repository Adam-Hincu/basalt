import { createViewModifierEventListener } from "@expo/ui/swift-ui/modifiers";
import { requireNativeView } from "expo";

import type { WaveformProps } from "./Waveform.types";

const NativeWaveform = requireNativeView<WaveformProps>(
  "Waveform",
  "WaveformView",
);

/**
 * Live recording waveform. Reads the mic level natively from the expo-audio
 * recorder on every display frame, so nothing is sent across the bridge while
 * it runs. Must be rendered inside an Expo UI `Host`.
 */
export function Waveform({ modifiers, ...props }: WaveformProps) {
  return (
    <NativeWaveform
      modifiers={modifiers}
      {...(modifiers ? createViewModifierEventListener(modifiers) : undefined)}
      {...props}
    />
  );
}
