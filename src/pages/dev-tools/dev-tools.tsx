import {
  isTerminalStatus,
  loadPersisted,
  onJobChange,
  process,
  resumePersisted,
  type JobStatus,
} from "@/api/basalt-api";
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
import {
  Button,
  Form,
  Host,
  ProgressView,
  Section,
  Text,
} from "@expo/ui/swift-ui";
import { buttonStyle, disabled, progressViewStyle } from "@expo/ui/swift-ui/modifiers";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Stack } from "expo-router";
import { useEffect, useState } from "react";

type SelectedFile = {
  fileUri: string;
  mimeType: string;
  fileName: string;
  byteSize: number;
};

export function DevToolsPage() {
  const { t } = useTranslation();
  const [file, setFile] = useState<SelectedFile | null>(null);
  const [storedFileName, setStoredFileName] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [uploadPercent, setUploadPercent] = useState<number | null>(null);
  const [response, setResponse] = useState<string | null>(null);

  useEffect(() => {
    function syncFromStore() {
      const stored = loadPersisted();
      if (!stored.ok || !stored.data) {
        return;
      }

      const snapshot = stored.data;
      setStatus(snapshot.status);
      setStoredFileName(snapshot.fileName ?? null);
      if (snapshot.fileName) {
        setFile((current) => {
          if (current) {
            return current;
          }
          try {
            const source = new File(snapshot.fileUri);
            if (!source.exists) {
              return current;
            }
            return {
              fileUri: snapshot.fileUri,
              mimeType: snapshot.mimeType,
              fileName: snapshot.fileName ?? source.name,
              byteSize: snapshot.byteSize,
            };
          } catch {
            return current;
          }
        });
      }
      if (snapshot.job?.result?.text) {
        setResponse(snapshot.job.result.text);
      } else if (snapshot.status === "FAILED" && snapshot.job?.error?.message) {
        setResponse(snapshot.job.error.message);
      }
      setSending(!isTerminalStatus(snapshot.status));
    }

    syncFromStore();
    const stop = onJobChange(syncFromStore);
    void resumePersisted();
    return stop;
  }, []);

  async function chooseAudio() {
    const picked = await DocumentPicker.getDocumentAsync({
      type: ["audio/*", "audio/mp4", "audio/x-m4a"],
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled || !picked.assets[0]) {
      return;
    }

    const asset = picked.assets[0];
    const source = new File(asset.uri);
    const byteSize = asset.size && asset.size > 0 ? asset.size : source.size;
    setFile({
      fileUri: asset.uri,
      mimeType: asset.mimeType || "audio/mp4",
      fileName: asset.name,
      byteSize,
    });
    setStatus(null);
    setUploadPercent(null);
    setResponse(null);
  }

  async function send() {
    if (!file || sending) {
      return;
    }

    setSending(true);
    setStatus(null);
    setUploadPercent(null);
    setResponse(null);

    const result = await process({
      ...file,
      onStatus: (next) => {
        setStatus(next);
        if (next !== "UPLOADING") {
          setUploadPercent(null);
        }
      },
      onUploadProgress: ({ bytesSent, totalBytes }) => {
        setStatus("UPLOADING");
        setUploadPercent(Math.min(100, Math.round((bytesSent / totalBytes) * 100)));
      },
    });

    setSending(false);
    if (result.ok) {
      setStatus(result.data.status);
      setResponse(result.data.result?.text ?? "");
      return;
    }

    if (result.error.code === "JOB_FAILED") {
      setStatus("FAILED");
    }
    setResponse(result.error.message);
  }

  const uploading = sending && status === "UPLOADING" && uploadPercent != null;

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint}>
        <Form>
          <Section title={t("devTools.api.title")}>
            <FormRow onPress={chooseAudio}>
              <Text modifiers={[flexLeading, fontStyle("body")]}>
                {t("devTools.api.chooseAudio")}
              </Text>
              <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>
                {file?.fileName ?? storedFileName ?? t("devTools.api.noFile")}
              </Text>
            </FormRow>
            <Button
              label={t("devTools.api.send")}
              onPress={() => {
                void send();
              }}
              modifiers={[buttonStyle("borderedProminent"), disabled(!file || sending)]}
            />
          </Section>
          <Section title={t("devTools.api.status")}>
            <Text modifiers={[flexLeading, fontStyle("body")]}>
              {status ?? t("devTools.api.idle")}
            </Text>
            {uploading ? (
              <>
                <ProgressView
                  value={(uploadPercent ?? 0) / 100}
                  modifiers={[progressViewStyle("linear")]}
                />
                <Text modifiers={[fontStyle("subheadline"), fg.secondary]}>
                  {t("devTools.api.percent", { percent: uploadPercent ?? 0 })}
                </Text>
              </>
            ) : null}
          </Section>
          {response != null && response.length > 0 ? (
            <Section title={t("devTools.api.response")}>
              <Text modifiers={[...wrapText, fontStyle("body")]}>{response}</Text>
            </Section>
          ) : null}
        </Form>
      </Host>
    </>
  );
}
