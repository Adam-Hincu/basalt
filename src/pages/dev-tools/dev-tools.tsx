import { listJobs, startJob, subscribe, type Job } from "@/api";
import { FormRow } from "@/components/ui/form-row";
import {
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import { Button, Form, Host, Section, Text } from "@expo/ui/swift-ui";
import * as DocumentPicker from "expo-document-picker";
import { Stack } from "expo-router";
import { useEffect, useRef, useState } from "react";

type PickedFile = {
  uri: string;
  mimeType: string;
  name: string;
  size?: number;
};

const LOG_LIMIT = 12;

export function DevToolsPage() {
  const { t } = useTranslation();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const lastStamp = useRef("");

  useEffect(() => {
    void listJobs().then((jobs) => {
      const latest = jobs[0];
      if (latest) {
        setJob(latest);
      }
    });
  }, []);

  useEffect(() => {
    if (!job?.clientRequestId) {
      return;
    }
    return subscribe(job.clientRequestId, (next) => {
      if (next) {
        setJob(next);
      }
    });
  }, [job?.clientRequestId]);

  useEffect(() => {
    if (!job) {
      return;
    }
    const stamp = `${job.updatedAt}:${job.status}:${job.error?.message ?? ""}:${job.result?.text ?? ""}`;
    if (stamp === lastStamp.current) {
      return;
    }
    lastStamp.current = stamp;
    const line =
      job.status === "failed" && job.error
        ? t("devTools.job.logFailed", { message: job.error.message })
        : t(`devTools.job.statuses.${job.status}`);
    setLogs((current) => [line, ...current].slice(0, LOG_LIMIT));
  }, [job, t]);

  async function chooseFile() {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["audio/*", "video/*"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled || picked.assets.length === 0) {
      return;
    }
    const asset = picked.assets[0];
    const next: PickedFile = {
      uri: asset.uri,
      mimeType: guessMime(asset.name, asset.mimeType),
      name: asset.name,
      size: asset.size ?? undefined,
    };
    setFile(next);
    setLogs((current) =>
      [t("devTools.job.logPicked", { name: next.name }), ...current].slice(
        0,
        LOG_LIMIT,
      ),
    );
  }

  async function send() {
    if (!file || busy) {
      return;
    }
    setBusy(true);
    const started = await startJob({
      uri: file.uri,
      mimeType: file.mimeType,
      byteSize: file.size,
      displayName: file.name,
    });
    setBusy(false);
    if (!started.ok) {
      setLogs((current) =>
        [t("devTools.job.logFailed", { message: started.error.message }), ...current].slice(
          0,
          LOG_LIMIT,
        ),
      );
      return;
    }
    lastStamp.current = "";
    setJob(started.data);
    setLogs((current) =>
      [t("devTools.job.logStarted"), ...current].slice(0, LOG_LIMIT),
    );
  }

  const statusLabel = job
    ? t(`devTools.job.statuses.${job.status}`)
    : t("devTools.job.idle");
  const statusStyle =
    job?.status === "completed"
      ? fg.success
      : job?.status === "failed"
        ? fg.destructive
        : fg.secondary;
  const response = job?.result?.text;
  const latest = logs[0];

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section title={t("devTools.job.file")}>
            <FormRow>
              <Text modifiers={[...wrapText, fontStyle("body")]}>
                {file?.name ?? t("devTools.job.noFile")}
              </Text>
            </FormRow>
            <Button
              label={t("devTools.job.chooseFile")}
              systemImage="folder"
              onPress={() => {
                void chooseFile();
              }}
            />
            <Button
              label={t("devTools.job.send")}
              systemImage="paperplane"
              onPress={() => {
                void send();
              }}
            />
          </Section>

          <Section title={t("devTools.job.status")}>
            <FormRow>
              <Text modifiers={[flexLeading, fontStyle("headline"), statusStyle]}>
                {statusLabel}
              </Text>
            </FormRow>
            {job?.error ? (
              <Text modifiers={[...wrapText, fontStyle("footnote"), fg.destructive]}>
                {job.error.message}
              </Text>
            ) : null}
            {latest ? (
              <Text modifiers={[...wrapText, fontStyle("footnote"), fg.secondary]}>
                {latest}
              </Text>
            ) : (
              <Text modifiers={[fontStyle("footnote"), fg.tertiary]}>
                {t("devTools.job.noActivity")}
              </Text>
            )}
          </Section>

          <Section
            title={t("devTools.job.response")}
            footer={
              job?.result?.model ? (
                <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                  {t("devTools.job.model")}: {job.result.model}
                </Text>
              ) : undefined
            }
          >
            <Text modifiers={[...wrapText, fontStyle("body")]}>
              {response ?? t("devTools.job.noResponse")}
            </Text>
          </Section>

          <Section title={t("devTools.job.activity")}>
            {logs.length === 0 ? (
              <Text modifiers={[fontStyle("footnote"), fg.tertiary]}>
                {t("devTools.job.noActivity")}
              </Text>
            ) : (
              logs.map((line, index) => (
                <Text
                  key={`${index}-${line}`}
                  modifiers={[...wrapText, fontStyle("footnote"), fg.secondary]}
                >
                  {line}
                </Text>
              ))
            )}
          </Section>
        </Form>
      </Host>
    </>
  );
}

function guessMime(name: string, mimeType?: string | null): string {
  if (mimeType && mimeType !== "application/octet-stream") {
    return mimeType;
  }
  const extension = name.split(".").pop()?.toLowerCase();
  switch (extension) {
    case "m4a":
      return "audio/mp4";
    case "mp3":
      return "audio/mpeg";
    case "wav":
      return "audio/wav";
    case "aac":
      return "audio/aac";
    case "flac":
      return "audio/flac";
    case "mp4":
      return "video/mp4";
    case "mov":
      return "video/quicktime";
    case "webm":
      return "video/webm";
    default:
      return mimeType ?? "audio/mp4";
  }
}
