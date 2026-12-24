import { process, type BasaltResult, type Job } from "@/api/basalt-api";
import { onJobChange } from "@/api/basalt-api/notify";
import { loadPersisted } from "@/api/basalt-api/persist";
import type { PersistedJob } from "@/api/basalt-api/types";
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
import { setSampleData, usesSampleData } from "@/placeholder/sample-data";
import { previewNames, resetPreviews, showPreview } from "@/preview";
import {
  Button,
  Form,
  Host,
  ProgressView,
  Section,
  Text,
  Toggle,
} from "@expo/ui/swift-ui";
import { disabled, progressViewStyle } from "@expo/ui/swift-ui/modifiers";
import { reloadAppAsync } from "expo";
import { getDocumentAsync } from "expo-document-picker";
import { File } from "expo-file-system";
import { Stack, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";

/** How long a sheet takes to close. */
const SHEET_MS = 700;

type PickedFile = {
  uri: string;
  name: string;
  mimeType: string;
  byteSize: number;
};

function readSnapshot(): PersistedJob | null {
  const stored = loadPersisted();
  return stored.ok ? stored.data : null;
}

function fileByteSize(uri: string, reported?: number): number {
  if (typeof reported === "number" && Number.isFinite(reported) && reported > 0) {
    return reported;
  }
  try {
    return new File(uri).size;
  } catch {
    return 0;
  }
}

function formatResult(result: BasaltResult<Job>): string {
  return JSON.stringify(result, null, 2);
}

export function DevToolsPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [file, setFile] = useState<PickedFile | null>(null);
  const [sending, setSending] = useState(false);
  const [snapshot, setSnapshot] = useState<PersistedJob | null>(readSnapshot);
  const [response, setResponse] = useState<string | null>(null);

  useEffect(() => {
    return onJobChange(() => {
      setSnapshot(readSnapshot());
    });
  }, []);

  const status = useMemo(() => {
    if (snapshot) {
      return snapshot.status;
    }
    if (sending) {
      return t("devTools.basaltApi.starting");
    }
    return t("devTools.basaltApi.idle");
  }, [sending, snapshot, t]);

  const upload = useMemo(() => {
    if (!snapshot || snapshot.status !== "UPLOADING" || snapshot.byteSize <= 0) {
      return null;
    }
    const offset = snapshot.upload?.offset ?? 0;
    const value = Math.min(1, Math.max(0, offset / snapshot.byteSize));
    return {
      value,
      percent: Math.round(value * 100),
    };
  }, [snapshot]);

  async function pickFile() {
    if (sending) {
      return;
    }
    const result = await getDocumentAsync({
      copyToCacheDirectory: true,
      multiple: false,
    });
    if (result.canceled || result.assets[0] == null) {
      return;
    }
    const asset = result.assets[0];
    setFile({
      uri: asset.uri,
      name: asset.name,
      mimeType: asset.mimeType?.trim() || "application/octet-stream",
      byteSize: fileByteSize(asset.uri, asset.size),
    });
    setResponse(null);
  }

  async function sendFile() {
    if (!file || sending) {
      return;
    }
    setSending(true);
    setResponse(null);
    const result = await process({
      fileUri: file.uri,
      mimeType: file.mimeType,
      fileName: file.name,
      byteSize: file.byteSize,
    });
    setResponse(formatResult(result));
    setSending(false);
  }

  /** They show on the main screen, once this sheet is gone. */
  function leave(then: () => void) {
    router.back();
    setTimeout(then, SHEET_MS);
  }

  return (
    <>
      <Stack.Header
        style={{ backgroundColor: "transparent" }}
        largeStyle={{ backgroundColor: "transparent" }}
      />
      <Host style={hostStyle.screen} seedColor={color.tint} collapsable={false}>
        <Form>
          <Section title={t("devTools.basaltApi.section")}>
            <FormRow onPress={() => void pickFile()}>
              <Text modifiers={[flexLeading]}>
                {file?.name ?? t("devTools.basaltApi.chooseFile")}
              </Text>
            </FormRow>
            <Button
              label={t("devTools.basaltApi.send")}
              onPress={() => void sendFile()}
              modifiers={[disabled(!file || sending)]}
            />
          </Section>
          <Section>
            <FormRow>
              <Text modifiers={[flexLeading]}>{t("devTools.basaltApi.status")}</Text>
              <Text modifiers={[fg.secondary]}>{status}</Text>
            </FormRow>
            {upload ? (
              <>
                <FormRow>
                  <Text modifiers={[flexLeading]}>
                    {t("devTools.basaltApi.progress")}
                  </Text>
                  <Text modifiers={[fg.secondary]}>
                    {t("devTools.basaltApi.percent", { percent: upload.percent })}
                  </Text>
                </FormRow>
                <ProgressView
                  value={upload.value}
                  modifiers={[progressViewStyle("linear")]}
                />
              </>
            ) : null}
          </Section>
          <Section
            footer={
              <Text modifiers={[fontStyle("footnote"), fg.secondary]}>
                {t("devTools.samples.description")}
              </Text>
            }
          >
            <Toggle
              label={t("devTools.samples.toggle")}
              isOn={usesSampleData}
              onIsOnChange={(next) => {
                setSampleData(next);
                void reloadAppAsync();
              }}
            />
          </Section>
          {usesSampleData ? (
            <Section title={t("devTools.previews.section")}>
              <Button
                label={t("devTools.previews.reset")}
                onPress={() => leave(resetPreviews)}
              />
              {previewNames.map((name) => (
                <FormRow key={name} onPress={() => leave(() => showPreview(name))}>
                  <Text modifiers={[flexLeading]}>{name}</Text>
                </FormRow>
              ))}
            </Section>
          ) : null}
          {response ? (
            <Section title={t("devTools.basaltApi.response")}>
              <Text
                modifiers={[
                  fontStyle("footnote", { design: "monospaced" }),
                  fg.secondary,
                  ...wrapText,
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
