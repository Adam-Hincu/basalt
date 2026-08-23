import {
  formatFileSize,
  recordingFailureMessageKey,
  useRecording,
  useRecordingPlayback,
} from "@/api";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  space,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Button,
  Form,
  Host,
  LabeledContent,
  Section,
  Text,
  VStack,
} from "@expo/ui/swift-ui";
import { buttonStyle, disabled, monospacedDigit } from "@expo/ui/swift-ui/modifiers";
import { Stack } from "expo-router";
import { useMemo } from "react";

function formatClock(durationMillis: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMillis / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`;
  }

  return `${minutes}:${pad(seconds)}`;
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

function formatRecordedAt(epochMs: number, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(epochMs));
}

export default function RecordScreen() {
  const { t, locale } = useTranslation();
  const recording = useRecording();
  const playback = useRecordingPlayback(recording.status.uri);

  const statusText = useMemo(() => {
    if (recording.status.permission === "denied") {
      return t("record.statusPermissionDenied");
    }

    if (recording.status.error != null) {
      return t(recordingFailureMessageKey[recording.status.error]);
    }

    if (recording.status.isRecording) {
      return `${t("record.statusRecording")} ${formatClock(recording.status.durationMillis)}`;
    }

    if (recording.status.uri) {
      return `${t("record.statusSaved")} (${formatClock(recording.status.durationMillis)})`;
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

          <Section
            title={t("record.libraryTitle")}
            footer={
              recording.recordings.length === 0 ? (
                <Text>{t("record.emptyLibrary")}</Text>
              ) : undefined
            }
          >
            {recording.recordings.map((item) => (
              <Button
                key={item.id}
                modifiers={[
                  disabled(
                    recording.status.isRecording || recording.status.isBusy,
                  ),
                ]}
                onPress={() => playback.play(item.uri)}
              >
                <LabeledContent
                  label={
                    <VStack
                      alignment="leading"
                      spacing={space.xxs}
                      modifiers={[flexLeading]}
                    >
                      <Text modifiers={[fontStyle("body"), ...wrapText]}>
                        {item.name}
                      </Text>
                      <Text
                        modifiers={[
                          fontStyle("footnote"),
                          fg.secondary,
                          ...wrapText,
                        ]}
                      >
                        {`${formatRecordedAt(item.createdAt, locale)} · ${formatFileSize(item.sizeBytes, { locale })}`}
                      </Text>
                    </VStack>
                  }
                >
                  <Text
                    modifiers={[
                      fontStyle("callout"),
                      fg.secondary,
                      monospacedDigit(),
                    ]}
                  >
                    {formatClock(item.durationMillis)}
                  </Text>
                </LabeledContent>
              </Button>
            ))}
          </Section>
        </Form>
      </Host>
    </>
  );
}
