import { type ReactNode } from "react";

import { useMicrophoneRecording } from "./use-microphone-recording";
import type { MicrophoneRecording } from "./types";

export function RecordingProvider({ children }: { children: ReactNode }) {
  return children;
}

export function useRecording(): MicrophoneRecording {
  return useMicrophoneRecording();
}
