import {
  useAudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useTranslation } from "@/i18n";

import { listRecordings, nextRecordingName, persistRecording } from "./library";
import { defaultRecordingOptions } from "./options";
import {
  configureAudioForRecording,
  getMicrophonePermission,
  requestMicrophonePermission,
} from "./permissions";
import type {
  MicrophoneRecording,
  MicrophoneRecordingStatus,
  SavedRecording,
} from "./types";

export function useMicrophoneRecording(
  options: RecordingOptions = defaultRecordingOptions,
): MicrophoneRecording {
  const { t } = useTranslation();
  const untitled = t("record.untitled");
  const recorder = useAudioRecorder(options);
  const [permission, setPermission] = useState<MicrophoneRecordingStatus["permission"]>(
    "undetermined",
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [savedUri, setSavedUri] = useState<string | null>(null);
  const [durationMillis, setDurationMillis] = useState(0);
  const [savedDurationMillis, setSavedDurationMillis] = useState(0);
  const [recordings, setRecordings] = useState<readonly SavedRecording[]>([]);
  const recordingStartedAt = useRef<number | null>(null);

  const refreshRecordings = useCallback(async () => {
    setRecordings(await listRecordings(untitled));
  }, [untitled]);

  useEffect(() => {
    void refreshRecordings();
  }, [refreshRecordings]);

  useEffect(() => {
    void (async () => {
      setPermission(await getMicrophonePermission());
      await configureAudioForRecording();
    })();
  }, []);

  useEffect(() => {
    if (!isRecording) {
      return;
    }

    const syncDuration = () => {
      if (recordingStartedAt.current != null) {
        setDurationMillis(Date.now() - recordingStartedAt.current);
      }
    };

    recordingStartedAt.current = Date.now();
    syncDuration();

    const id = setInterval(syncDuration, 250);
    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        syncDuration();
      }
    });

    return () => {
      clearInterval(id);
      appStateSubscription.remove();
    };
  }, [isRecording]);

  const requestPermission = useCallback(async () => {
    const granted = await requestMicrophonePermission();
    setPermission(granted ? "granted" : "denied");
    return granted;
  }, []);

  const start = useCallback(async () => {
    if (isBusy || isRecording) {
      return;
    }

    setIsBusy(true);
    try {
      if (permission !== "granted") {
        const granted = await requestPermission();
        if (!granted) {
          return;
        }
      }

      setSavedUri(null);
      setSavedDurationMillis(0);
      await configureAudioForRecording();
      await recorder.prepareToRecordAsync();
      recorder.record();
      setIsRecording(true);
    } finally {
      setIsBusy(false);
    }
  }, [isBusy, isRecording, permission, recorder, requestPermission]);

  const stop = useCallback(async () => {
    if (isBusy || !isRecording) {
      return null;
    }

    setIsBusy(true);
    try {
      await recorder.stop();
      const uri = recorder.uri;
      const elapsed =
        recordingStartedAt.current != null
          ? Date.now() - recordingStartedAt.current
          : durationMillis;
      setIsRecording(false);
      setDurationMillis(0);
      recordingStartedAt.current = null;
      setSavedDurationMillis(elapsed);

      if (!uri) {
        setSavedUri(null);
        return null;
      }

      try {
        const saved = await persistRecording({
          sourceUri: uri,
          durationMillis: elapsed,
          name: nextRecordingName(recordings, untitled),
        });
        setSavedUri(saved.uri);
        setRecordings(await listRecordings(untitled));
        return saved.uri;
      } catch {
        setSavedUri(uri);
        await refreshRecordings();
        return uri;
      }
    } finally {
      setIsBusy(false);
    }
  }, [durationMillis, isBusy, isRecording, recorder, recordings, refreshRecordings, untitled]);

  const pause = useCallback(() => {
    recorder.pause();
  }, [recorder]);

  const status = useMemo(
    (): MicrophoneRecordingStatus => ({
      permission,
      isRecording,
      isBusy,
      durationMillis: isRecording ? durationMillis : savedDurationMillis,
      uri: savedUri,
      canRecord: permission === "granted" || permission === "undetermined",
    }),
    [
      permission,
      isRecording,
      isBusy,
      durationMillis,
      savedDurationMillis,
      savedUri,
    ],
  );

  return {
    status,
    recordings,
    requestPermission,
    start,
    stop,
    pause,
    refreshRecordings,
  };
}
