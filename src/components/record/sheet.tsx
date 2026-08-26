import { openAppSettings, useRecording } from "@/api/audio";
import { BottomSheet } from "@/components/bottom-sheet";
import { EmptyState } from "@/components/empty-state";
import { pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { HStack, Spacer, VStack } from "@expo/ui/swift-ui";
import {
  frame,
  interactiveDismissDisabled,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import { RecordSheetButton } from "./controls";
import { RecordButton } from "./record-button";
import { Waveform } from "./waveform";

/**
 * Recording sheet. Fitted to content while capturing — a single detent, so it
 * cannot expand or collapse. Drag indicator is hidden and interactive dismiss
 * is disabled; only the stop button closes the sheet.
 *
 * Until the microphone is granted, the sheet shows a dismissable empty state:
 * Continue runs the system prompt while iOS will still ask; Open Settings is
 * used after a denial (`Linking.openSettings`).
 */
export function RecordSheet() {
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
  const contentWidth = Math.max(0, Math.round(windowWidth) - space.xl * 2);
  const {
    status,
    start,
    stop,
    pause,
    resume,
    requestPermission,
    refreshPermission,
  } = useRecording();
  const [isPresented, setIsPresented] = useState(false);
  const [hasRecorded, setHasRecorded] = useState(false);
  const dismissAfterStop = useRef(false);
  const wasPresentedRef = useRef(false);
  const wasGrantedRef = useRef(status.permission === "granted");
  const pending = status.pendingControl;
  const pausePending = pending === "pause" || pending === "resume";
  const stopPending = pending === "stop";
  const pauseEnabled = status.isRecording && !status.isBusy && pending == null;
  const stopEnabled =
    status.isRecording && !status.isBusy && pending !== "stop";
  const needsMicrophone = status.permission !== "granted";
  const canAskAgain = status.permission === "undetermined";

  useEffect(() => {
    if (!isPresented) {
      return;
    }

    void refreshPermission();
  }, [isPresented, refreshPermission]);

  useEffect(() => {
    const justPresented = isPresented && !wasPresentedRef.current;
    const justGranted =
      status.permission === "granted" && !wasGrantedRef.current;
    wasPresentedRef.current = isPresented;
    wasGrantedRef.current = status.permission === "granted";

    if (
      !isPresented ||
      status.isBusy ||
      status.isRecording ||
      status.permission !== "granted"
    ) {
      return;
    }

    if (!justPresented && !justGranted) {
      return;
    }

    void start();
  }, [isPresented, start, status.isBusy, status.isRecording, status.permission]);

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

    if (status.error != null && status.error !== "resume") {
      dismissSheet();
    }
  }, [isPresented, status.error, status.isBusy, status.isRecording]);

  return (
    <BottomSheet
      isPresented={isPresented}
      onIsPresentedChange={(presented) => {
        if (!presented && !needsMicrophone && !dismissAfterStop.current) {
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
      modifiers={
        needsMicrophone
          ? [presentationDragIndicator("hidden")]
          : [
              interactiveDismissDisabled(),
              presentationDragIndicator("hidden"),
            ]
      }
    >
      {needsMicrophone ? (
        <VStack
          spacing={space.lg}
          alignment="center"
          modifiers={[pad.all("lg"), frame({ maxWidth: Infinity })]}
        >
          <HStack modifiers={[frame({ maxWidth: Infinity })]}>
            <Spacer />
            <BottomSheet.Button
              icon="xmark"
              accessibilityLabel={t("common.close")}
              onPress={() => {
                setIsPresented(false);
              }}
            />
          </HStack>
          <EmptyState
            embedded
            title={
              canAskAgain
                ? t("record.permissionTitle")
                : t("record.permissionDeniedTitle")
            }
            description={
              canAskAgain
                ? t("record.permissionDescription")
                : t("record.permissionDeniedDescription")
            }
            systemImage={canAskAgain ? "mic" : "mic.slash"}
            button={{
              label: canAskAgain
                ? t("record.permissionAllow")
                : t("record.permissionOpenSettings"),
              systemImage: canAskAgain ? "mic" : "gearshape",
              onPress: () => {
                if (canAskAgain) {
                  void (async () => {
                    const granted = await requestPermission();
                    if (!granted) {
                      void Haptics.notificationAsync(
                        Haptics.NotificationFeedbackType.Warning,
                      );
                    }
                  })();
                  return;
                }

                void openAppSettings().catch((error) => {
                  console.warn("[recording] Failed to open Settings", error);
                });
              },
            }}
          />
        </VStack>
      ) : (
        <VStack
          alignment="center"
          spacing={space.xxxl}
          modifiers={[pad.y("xxl"), pad.x("xl")]}
        >
          <Waveform width={contentWidth} />
          <HStack spacing={space.sm}>
            <RecordSheetButton
              label={status.isPaused ? t("record.resume") : t("record.pause")}
              pendingLabel={
                status.isPaused ? t("record.resuming") : t("record.pausing")
              }
              systemImage={status.isPaused ? "play.fill" : "pause.fill"}
              pending={pausePending}
              enabled={pauseEnabled}
              onPress={() => {
                void (async () => {
                  const ok = status.isPaused ? await resume() : await pause();
                  if (!ok) {
                    void Haptics.notificationAsync(
                      Haptics.NotificationFeedbackType.Warning,
                    );
                    return;
                  }
                  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                })();
              }}
            />
            <RecordSheetButton
              label={t("record.stop")}
              pendingLabel={t("record.saving")}
              systemImage="stop.fill"
              pending={stopPending}
              enabled={stopEnabled}
              destructive
              onPress={() => {
                void (async () => {
                  const result = await stop();
                  if (!result.ended) {
                    void Haptics.notificationAsync(
                      Haptics.NotificationFeedbackType.Warning,
                    );
                    return;
                  }

                  dismissSheet();
                  if (result.uri != null) {
                    void Haptics.notificationAsync(
                      Haptics.NotificationFeedbackType.Success,
                    );
                  }
                })();
              }}
            />
          </HStack>
        </VStack>
      )}
    </BottomSheet>
  );
}
