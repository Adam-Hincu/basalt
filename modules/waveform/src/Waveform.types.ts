import type { CommonViewModifierProps } from "@expo/ui/swift-ui";
import type { AudioRecorder } from "expo-audio";
import type { ColorValue } from "react-native";

export type WaveformProps = {
  /** Recorder to meter. `null` before recording starts and after it stops. */
  recorder: AudioRecorder | null;
  /** Freezes the scroll while recording is paused. */
  paused?: boolean;
  /** Pill width and dot diameter, in points. */
  bar: number;
  /** Gap between slots, in points. */
  gap: number;
  /** Tallest pill and fixed view height, in points. */
  height: number;
  /** Recorded pill color. */
  tint: ColorValue;
  /** Upcoming dot color. Use an opaque color so the fade blends exactly. */
  track: ColorValue;
} & CommonViewModifierProps;
