import { openAppSettings, useRecording } from "@/api/audio";
import { color, pad, space } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Alert,
  BottomSheet,
  Button,
  Group,
  HStack,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import {
  frame,
  interactiveDismissDisabled,
  presentationBackground,
  presentationDragIndicator,
} from "@expo/ui/swift-ui/modifiers";
import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import { useWindowDimensions } from "react-native";
import { RecordSheetButton } from "./controls";
import { RecordButton } from "./record-button";
import { Waveform } from "./waveform";

type PermissionAlert = "ask" | "denied";

/**
 * Recording sheet. Fitted to content — a single detent, so it cannot
 * expand or collapse. Drag indicator is hidden and interactive dismiss
 * is disabled; only the stop button closes the sheet. Solid background
 * opts the sheet out of Liquid Glass.
 *
 * Microphone access is requested from the shutter. Undetermined shows a
 * reason-first alert, then the system prompt. Denied opens Settings.
 */
export function RecordSheet() {
  const { t } = useTranslation();
  const { width: windowWidth } = useWindowDimensions();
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
  const [permissionAlert, setPermissionAlert] = useState<PermissionAlert | null>(
    null,
  );
  const dismissAfterStop = useRef(false);
  const wasPresentedRef = useRef(false);
  const pending = status.pendingControl;
  const pausePending = pending === "pause" || pending === "resume";
  const stopPending = pending === "stop";
  const pauseEnabled = status.isRecording && !status.isBusy && pending == null;
  const stopEnabled =
    status.isRecording && !status.isBusy && pending !== "stop";
  const waveformWidth = Math.max(0, windowWidth - space.xl * 2);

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

    if (status.permission === "denied" || (status.error != null && status.error !== "resume")) {
      dismissSheet();
    }
  }, [
    isPresented,
    status.error,
    status.isBusy,
    status.isRecording,
    status.permission,
  ]);

  const openRecording = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPermissionAlert(null);
    setIsPresented(true);
  };

  const onRecordPress = () => {
    if (status.isBusy || status.isRecording) {
      return;
    }

    if (status.permission === "denied") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPermissionAlert("denied");
      return;
    }

    if (status.permission === "undetermined") {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setPermissionAlert("ask");
      return;
    }

    openRecording();
  };

  const onAllowMicrophone = () => {
    void (async () => {
      const granted = await requestPermission();
      if (granted) {
        openRecording();
        return;
      }

      const next = await refreshPermission();
      if (next === "denied") {
        setPermissionAlert("denied");
        return;
      }

      setPermissionAlert(null);
    })();
  };

  return (
    <Alert
      title={
        permissionAlert === "denied"
          ? t("record.permissionDeniedTitle")
          : t("record.permissionTitle")
      }
      isPresented={permissionAlert != null}
      onIsPresentedChange={(presented) => {
        if (!presented) {
          setPermissionAlert(null);
        }
      }}
    >
      <Alert.Trigger>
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
          anchor={<RecordButton onPress={onRecordPress} />}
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
              <Waveform width={waveformWidth} />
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
          </Group>
        </BottomSheet>
      </Alert.Trigger>
      <Alert.Actions>
        {permissionAlert === "denied" ? (
          <Button
            label={t("record.permissionOpenSettings")}
            onPress={() => {
              void openAppSettings();
            }}
          />
        ) : (
          <Button
            label={t("record.permissionAllow")}
            onPress={onAllowMicrophone}
          />
        )}
        <Button label={t("record.cancel")} role="cancel" />
      </Alert.Actions>
      <Alert.Message>
        <Text>
          {permissionAlert === "denied"
            ? t("record.permissionDeniedDescription")
            : t("record.permissionDescription")}
        </Text>
      </Alert.Message>
    </Alert>
  );
}
