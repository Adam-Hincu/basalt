import { useRecording } from "@/api/audio";
import { color, pad, space } from "@/constants/tokens";
import { BottomSheet, Group, VStack } from "@expo/ui/swift-ui";
import {
    frame,
    interactiveDismissDisabled,
    presentationBackground,
    presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { RecordButton } from "./record-button";
import { StopButton } from "./stop-button";
import { Waveform } from "./waveform";

/**
 * Recording sheet. Fitted to content — a single detent, so it cannot
 * expand or collapse. Drag indicator is hidden and interactive dismiss
 * is disabled; only the stop button closes the sheet. Solid background
 * opts the sheet out of Liquid Glass.
 */
export function RecordSheet() {
  const { status, start, stop } = useRecording();
  const [isPresented, setIsPresented] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const dismissAfterStop = useRef(false);
  const wasPresentedRef = useRef(false);
  const isSaving = status.isBusy && hasRecorded;

  useEffect(() => {
    const justPresented = isPresented && !wasPresentedRef.current;
    wasPresentedRef.current = isPresented;

    if (
      !justPresented ||
      status.isBusy ||
      status.isRecording
    ) {
      return;
    }

    void start();
  }, [isPresented, start, status.isBusy, status.isRecording]);

  const dismissSheet = () => {
    dismissAfterStop.current = true;
    setHasRecorded(false);
    setIsPresented(false);
  };

  useEffect(() => {
    if (status.isRecording) {
      setHasRecorded(true);
      return;
    }

    if (!hasRecorded || !isPresented || status.isBusy) {
      return;
    }

    dismissSheet();
  }, [hasRecorded, isPresented, status.isBusy, status.isRecording]);

  useEffect(() => {
    if (!isPresented) {
      setHasRecorded(false);
    }
  }, [isPresented]);

  useEffect(() => {
    if (!isPresented || status.isBusy || status.isRecording) {
      return;
    }

    if (status.permission === "denied" || status.error != null) {
      dismissSheet();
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
        if (!presented && !dismissAfterStop.current) {
          setIsPresented(true);
          return;
        }

        setIsPresented(presented);
        dismissAfterStop.current = false;
      }}
      fitToContents
      anchor={
        <RecordButton
          onPress={() => {
            if (status.isBusy || status.isRecording) {
              return;
            }

            void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setIsPresented(true);
          }}
        />
      }
    >
      <Group
        modifiers={[
          interactiveDismissDisabled(),
          presentationDragIndicator("hidden"),
          presentationBackground(color.background as string),
        ]}
      >
        <VStack
          alignment="center"
          spacing={space.xxxl}
          modifiers={[pad.y("xxl"), pad.x("xl"), frame({ maxWidth: Infinity })]}
        >
          <Waveform />
          <StopButton
            saving={isSaving}
            onPress={() => {
              if (status.isBusy || isSaving) {
                return;
              }

              void (async () => {
                dismissSheet();
                const uri = await stop();
                if (uri != null) {
                  void Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success,
                  );
                }
              })();
            }}
          />
        </VStack>
      </Group>
    </BottomSheet>
  );
}
