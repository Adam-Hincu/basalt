import { process, type JobStatus } from "@/api/basalt-api";
import { onJobChange } from "@/api/basalt-api/notify";
import { loadPersisted } from "@/api/basalt-api/persist";
import type { PersistedJob } from "@/api/basalt-api/types";
import { FormRow } from "@/components/ui/form-row";
import {
  brandTint,
  color,
  fg,
  flexLeading,
  fontStyle,
  hostStyle,
  wrapText,
} from "@/constants/tokens";
import { useTranslation } from "@/i18n";
import {
  Form,
  Host,
  ProgressView,
  Section,
  Spacer,
  Text,
} from "@expo/ui/swift-ui";
import { progressViewStyle, textSelection } from "@expo/ui/swift-ui/modifiers";
import * as DocumentPicker from "expo-document-picker";
import { File } from "expo-file-system";
import { Stack } from "expo-router";
import { useCallback, useEffect, useState } from "react";

type PickedFile = {
  fileUri: string;
  mimeType: string;
  fileName?: string;
  byteSize: number;
};

function readProgress(snapshot: PersistedJob): number | null {
  if (snapshot.status !== "UPLOAD_READY" && snapshot.status !== "UPLOADING") {
    return null;
  }
  if (snapshot.byteSize <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, (snapshot.upload?.offset ?? 0) / snapshot.byteSize));
}

export function DevToolsPage() {
  const { t } = useTranslation();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<JobStatus | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [response, setResponse] = useState<string | null>(null);

  useEffect(() => {
    const apply = () => {
      const stored = loadPersisted();
      if (!stored.ok || !stored.data) {
        return;
      }
      setStatus(stored.data.status);
      setProgress(readProgress(stored.data));
    };

    apply();
    return onJobChange(apply);
  }, []);

  const pickFile = useCallback(async () => {
    const picked = await DocumentPicker.getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (picked.canceled) {
      return;
    }

    const asset = picked.assets[0];
    if (!asset) {
      return;
    }

    const source = new File(asset.uri);
    const byteSize = source.size > 0 ? source.size : (asset.size ?? 0);
    setFile({
      fileUri: asset.uri,
      mimeType: asset.mimeType?.trim() || "application/octet-stream",
      fileName: asset.name || undefined,
      byteSize,
    });
    setResponse(null);
  }, []);

  const send = useCallback(async () => {
    if (!file || sending) {
      return;
    }

    setSending(true);
    setStatus(null);
    setProgress(null);
    setResponse(null);

    const result = await process({
      fileUri: file.fileUri,
      mimeType: file.mimeType,
      fileName: file.fileName,
      byteSize: file.byteSize,
    });

    setSending(false);
    if (result.ok) {
      setStatus(result.data.status);
      setProgress(null);
    }
    setResponse(JSON.stringify(result, null, 2));
  }, [file, sending]);

  const canSend = file != null && !sending;
  const progressPercent =
    progress != null ? Math.round(progress * 100) : null;

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section>
            <FormRow onPress={sending ? undefined : pickFile}>
              <Text modifiers={[flexLeading]}>
                {t("devTools.basaltApi.selectFile")}
              </Text>
              <Text modifiers={[fg.secondary]}>
                {file
                  ? (file.fileName ?? file.mimeType)
                  : t("devTools.basaltApi.noFile")}
              </Text>
            </FormRow>
            <FormRow onPress={canSend ? send : undefined}>
              <Spacer />
              <Text modifiers={[canSend ? fg.tint : fg.tertiary]}>
                {t("devTools.basaltApi.send")}
              </Text>
              <Spacer />
            </FormRow>
          </Section>
          <Section>
            <FormRow>
              <Text modifiers={[flexLeading]}>
                {t("devTools.basaltApi.status")}
              </Text>
              <Text modifiers={[fg.secondary]}>
                {status ?? t("devTools.basaltApi.idle")}
              </Text>
            </FormRow>
            {progressPercent != null ? (
              <FormRow>
                <Text modifiers={[flexLeading]}>
                  {t("devTools.basaltApi.progress")}
                </Text>
                <Text modifiers={[fg.secondary]}>
                  {t("job.uploadingPercent", { percent: progressPercent })}
                </Text>
              </FormRow>
            ) : null}
            {progress != null ? (
              <ProgressView
                value={progress}
                modifiers={[progressViewStyle("linear"), brandTint, flexLeading]}
              />
            ) : null}
          </Section>
          {response ? (
            <Section title={t("devTools.basaltApi.response")}>
              <Text
                modifiers={[
                  fontStyle("footnote", { design: "monospaced" }),
                  fg.secondary,
                  ...wrapText,
                  textSelection(true),
                ]}
              >
                {response}
              </Text>
            </Section>
          ) : null}
        </Form>
      </Host>
    </>
  );
}
