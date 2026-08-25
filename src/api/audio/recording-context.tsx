import { addUserInteractionListener } from "expo-widgets";
import {
    createContext,
    useContext,
    useEffect,
    type ReactNode,
} from "react";

import { subscribeNoteCatalog } from "./note-catalog-events";

import { RECORDING_STOP_TARGET } from "./live-activity";
import type { MicrophoneRecording } from "./types";
import { useMicrophoneRecording } from "./use-microphone-recording";

const RecordingContext = createContext<MicrophoneRecording | null>(null);

export function RecordingProvider({ children }: { children: ReactNode }) {
  const recording = useMicrophoneRecording();

  useEffect(() => {
    return subscribeNoteCatalog(() => {
      void recording.refreshRecordings();
      if (recording.trashNotesReady) {
        void recording.refreshTrash();
      }
    });
  }, [recording.refreshRecordings, recording.refreshTrash, recording.trashNotesReady]);

  useEffect(() => {
    const subscription = addUserInteractionListener((event) => {
      if (event.target !== RECORDING_STOP_TARGET) {
        return;
      }

      void recording.stop();
    });

    return () => {
      subscription.remove();
    };
  }, [recording.stop]);

  return (
    <RecordingContext.Provider value={recording}>
      {children}
    </RecordingContext.Provider>
  );
}

export function useRecording(): MicrophoneRecording {
  const recording = useContext(RecordingContext);
  if (!recording) {
    throw new Error("useRecording must be used within RecordingProvider");
  }

  return recording;
}
