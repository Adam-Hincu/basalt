import { useRecording } from "@/api/audio";
import { color, pad, space } from "@/constants/tokens";
import { BottomSheet, Group, VStack } from "@expo/ui/swift-ui";
import {
  frame,
  presentationBackground,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import { useEffect, useRef, useState } from "react";
import { RecordButton } from "./record-button";
import { StopButton } from "./stop-button";
import { Waveform } from "./waveform";

/**
 * Recording sheet. Fitted to content — a single detent, so it cannot
 * expand or collapse. Drag indicator is hidden. Solid background opts
 * the sheet out of Liquid Glass.
 */
export function RecordSheet() {
  const { status, start, stop } = useRecording();
  const [isPresented, setIsPresented] = useState(false);
  const hadRecording = useRef(false);

  useEffect(() => {
    if (status.isRecording) {
      hadRecording.current = true;
      return;
    }

    if (!hadRecording.current || !isPresented || status.isBusy) {
      return;
    }

    hadRecording.current = false;
    setIsPresented(false);
  }, [isPresented, status.isBusy, status.isRecording]);

  useEffect(() => {
    if (!isPresented || status.isBusy || status.isRecording) {
      return;
    }

    if (status.permission === "denied" || status.error != null) {
      setIsPresented(false);
    }
  }, [
    isPresented,
    status.error,
    status.isBusy,
    status.isRecording,
    status.permission,
  ]);

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={(presented) => {
        setIsPresented(presented);
        if (!presented) {
          void stop();
        }
      }}
      fitToContents
      anchor={
        <RecordButton
          onPress={() => {
            if (status.isBusy) {
              return;
            }

            setIsPresented(true);
            void start();
          }}
        />
      }
    >
      <Group
        modifiers={[
          presentationDragIndicator("hidden"),
          presentationBackground(color.background as string),
        ]}
      >
        <VStack
          alignment="center"
          spacing={space.lg}
          modifiers={[pad.y("lg"), pad.x("lg"), frame({ maxWidth: Infinity })]}
        >
          <Waveform />
          <StopButton
            onPress={() => {
              setIsPresented(false);
              void stop();
            }}
          />
        </VStack>
      </Group>
    </BottomSheet>
  );
}
