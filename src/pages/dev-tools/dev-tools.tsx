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
import { Button, Form, Host, ProgressView, Section, Text } from "@expo/ui/swift-ui";
import { progressViewStyle } from "@expo/ui/swift-ui/modifiers";
import * as DocumentPicker from "expo-document-picker";
import { Stack } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";

type PickedFile = {
  uri: string;
  mimeType: string;
  name: string;
  size?: number;
};

type ActivityEntry = {
  id: string;
  at: number;
  message: string;
};

const LOG_LIMIT = 24;
const TERMINAL = new Set<Job["status"]>(["completed", "failed"]);

export function DevToolsPage() {
  const { t } = useTranslation();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [logs, setLogs] = useState<ActivityEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const lastStatus = useRef("");
  const lastJobId = useRef<string | null>(null);
  const lastFileId = useRef<string | null>(null);
  const lastProgress = useRef(-1);
  const logSeq = useRef(0);

  const pushLog = useCallback((message: string) => {
    logSeq.current += 1;
    setLogs((current) =>
      [{ id: `${Date.now()}-${logSeq.current}`, at: Date.now(), message }, ...current].slice(
        0,
        LOG_LIMIT,
      ),
    );
  }, []);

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
    if (!job || TERMINAL.has(job.status)) {
      return;
    }
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);
    return () => {
      clearInterval(timer);
    };
  }, [job]);

  useEffect(() => {
    if (!job) {
      return;
    }

    const statusStamp = `${job.status}:${job.error?.message ?? ""}:${job.result?.text ?? ""}`;
    if (statusStamp !== lastStatus.current) {
      lastStatus.current = statusStamp;
      const line =
        job.status === "failed" && job.error
          ? t("devTools.job.logFailed", { message: job.error.message })
          : t(`devTools.job.statuses.${job.status}`);
      pushLog(line);
    }

    if (job.jobId && job.jobId !== lastJobId.current) {
      lastJobId.current = job.jobId;
      pushLog(t("devTools.job.logJobCreated", { jobId: shortId(job.jobId) }));
    }

    if (job.fileId && job.fileId !== lastFileId.current) {
      lastFileId.current = job.fileId;
      pushLog(t("devTools.job.logFileReady", { fileId: shortId(job.fileId) }));
    }

    if (job.progress && job.progress.totalBytes > 0) {
      const percent = Math.floor((job.progress.bytesSent / job.progress.totalBytes) * 100);
      const bucket = Math.floor(percent / 10) * 10;
      if (bucket > lastProgress.current) {
        lastProgress.current = bucket;
        pushLog(
          t("devTools.job.logUploadProgress", {
            percent: `${bucket}`,
            sent: formatBytes(job.progress.bytesSent),
            total: formatBytes(job.progress.totalBytes),
          }),
        );
      }
    }
  }, [job, pushLog, t]);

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
    pushLog(t("devTools.job.logPicked", { name: next.name }));
  }

  async function send() {
    if (!file || busy) {
      return;
    }
    setBusy(true);
    lastStatus.current = "";
    lastJobId.current = null;
    lastFileId.current = null;
    lastProgress.current = -1;
    const started = await startJob({
      uri: file.uri,
      mimeType: file.mimeType,
      byteSize: file.size,
      displayName: file.name,
    });
    setBusy(false);
    if (!started.ok) {
      pushLog(t("devTools.job.logFailed", { message: started.error.message }));
      return;
    }
    setJob(started.data);
    pushLog(t("devTools.job.logStarted"));
  }

  const statusLabel = job
    ? t(`devTools.job.statuses.${job.status}`)
    : t("devTools.job.idle");
  const phaseLabel = job ? (() => {
    switch (job.status) {
      case "queued":
        return job.jobId
          ? t("devTools.job.phase.waitingCapacity")
          : t("devTools.job.phase.creating");
      case "awaiting_upload":
        if (job.progress && job.progress.totalBytes > 0 && job.progress.bytesSent > 0) {
          const percent = Math.min(
            100,
            Math.round((job.progress.bytesSent / job.progress.totalBytes) * 100),
          );
          return t("devTools.job.phase.uploading", {
            percent: `${percent}`,
            sent: formatBytes(job.progress.bytesSent),
            total: formatBytes(job.progress.totalBytes),
          });
        }
        return t("devTools.job.phase.readyUpload");
      case "processing":
        return job.fileId
          ? t("devTools.job.phase.processing")
          : t("devTools.job.phase.reporting");
      case "completed":
        return t("devTools.job.phase.completed");
      case "failed":
        return t("devTools.job.phase.failed");
      default:
        return t("devTools.job.phase.creating");
    }
  })() : null;
  const statusStyle =
    job?.status === "completed"
      ? fg.success
      : job?.status === "failed"
        ? fg.destructive
        : fg.secondary;
  const response = job?.result?.text;
  const active = job != null && !TERMINAL.has(job.status);
  const elapsed = job ? formatDuration(now - job.createdAt) : null;
  const uploadPercent =
    job?.progress && job.progress.totalBytes > 0
      ? Math.min(100, Math.round((job.progress.bytesSent / job.progress.totalBytes) * 100))
      : null;
  const activityText =
    logs.length === 0
      ? t("devTools.job.noActivity")
      : logs
          .map((entry) =>
            t("devTools.job.logLine", {
              time: formatClock(entry.at),
              message: entry.message,
            }),
          )
          .join("\n");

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
            {file?.size ? (
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {formatBytes(file.size)}
              </Text>
            ) : null}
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
              {active ? (
                <ProgressView modifiers={[progressViewStyle("circular")]} />
              ) : null}
              <Text modifiers={[flexLeading, fontStyle("headline"), statusStyle]}>
                {statusLabel}
              </Text>
            </FormRow>
            {phaseLabel ? (
              <Text modifiers={[...wrapText, fontStyle("subheadline"), fg.secondary]}>
                {phaseLabel}
              </Text>
            ) : null}
            {elapsed && active ? (
              <Text modifiers={[fontStyle("footnote"), fg.tertiary]}>
                {t("devTools.job.elapsed", { duration: elapsed })}
              </Text>
            ) : null}
            {uploadPercent != null && job?.status === "awaiting_upload" ? (
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {t("devTools.job.uploadProgress", {
                  percent: `${uploadPercent}`,
                  sent: formatBytes(job.progress?.bytesSent ?? 0),
                  total: formatBytes(job.progress?.totalBytes ?? 0),
                })}
              </Text>
            ) : null}
            {job?.jobId ? (
              <Text modifiers={[...wrapText, fontStyle("caption2", { design: "monospaced" }), fg.tertiary]}>
                {t("devTools.job.jobId")}: {job.jobId}
              </Text>
            ) : null}
            {job?.error ? (
              <Text modifiers={[...wrapText, fontStyle("footnote"), fg.destructive]}>
                {job.error.message}
              </Text>
            ) : null}
            {job ? (
              <Text modifiers={[fontStyle("footnote"), fg.tertiary]}>
                {t("devTools.job.lastUpdated", {
                  time: formatClock(job.updatedAt),
                })}
              </Text>
            ) : null}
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
            <Text
              modifiers={[
                ...wrapText,
                fontStyle("footnote"),
                logs.length === 0 ? fg.tertiary : fg.secondary,
              ]}
            >
              {activityText}
            </Text>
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

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) {
    return `${seconds}s`;
  }
  return `${minutes}m ${seconds}s`;
}

function formatClock(timestamp: number): string {
  return new Date(timestamp).toLocaleTimeString(undefined, {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function shortId(value: string): string {
  if (value.length <= 16) {
    return value;
  }
  return `${value.slice(0, 8)}…${value.slice(-6)}`;
}
