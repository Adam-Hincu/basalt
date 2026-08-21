import {
  useMicrophoneRecording,
  useRecordingPlayback,
} from "@/audio";
import { color, fg, fontStyle, hostStyle } from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Form, Host, Section, Text } from "@expo/ui/swift-ui";
import { buttonStyle, disabled } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useMemo } from "react";

function formatSeconds(durationMillis: number): string {
  return (durationMillis / 1000).toFixed(1);
}

export default function RecordScreen() {
  const { t } = useTranslation();
  const recording = useMicrophoneRecording();
  const playback = useRecordingPlayback(recording.status.uri);

  const statusText = useMemo(() => {
    if (recording.status.permission === "denied") {
      return t("record.statusPermissionDenied");
    }

    if (recording.status.isRecording) {
      return `${t("record.statusRecording")} ${formatSeconds(recording.status.durationMillis)}s`;
    }

    if (recording.status.uri) {
      return `${t("record.statusSaved")} (${formatSeconds(recording.status.durationMillis)}s)`;
    }

    return t("record.statusReady");
  }, [recording.status, t]);

  const canPlay =
    recording.status.uri != null &&
    !recording.status.isRecording &&
    !recording.status.isBusy;

  const toggleRecording = () => {
    if (recording.status.isBusy) {
      return;
    }

    if (recording.status.isRecording) {
      void recording.stop();
      return;
    }

    void recording.start();
  };

  return (
    <>
      <Stack.Screen options={{ title: t("record.title") }} />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <Form>
          <Section title={t("record.sectionTitle")}>
            <Text modifiers={[fontStyle("body"), fg.secondary]}>
              {statusText}
            </Text>

            <Button
              label={
                recording.status.isRecording
                  ? t("record.stop")
                  : t("record.record")
              }
              systemImage={
                recording.status.isRecording ? "stop.circle.fill" : "mic.circle.fill"
              }
              modifiers={[
                buttonStyle("borderedProminent"),
                disabled(recording.status.isBusy),
              ]}
              onPress={toggleRecording}
            />

            <Button
              label={t("record.play")}
              systemImage="play.circle.fill"
              modifiers={[
                buttonStyle("bordered"),
                disabled(!canPlay),
              ]}
              onPress={playback.play}
            />
          </Section>
        </Form>
      </Host>
    </>
  );
}
