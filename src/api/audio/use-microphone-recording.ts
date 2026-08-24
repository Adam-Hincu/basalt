import {
  useAudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useTranslation } from "@/i18n";

import {
  dismissRecordingLiveActivities,
  ensureRecordingLiveActivity,
  presentRecordingLiveActivity,
  recoverIdleLiveActivities,
} from "./live-activity";
import { meteringToLevel } from "./metering";
import { defaultRecordingOptions } from "./options";
import {
  configureAudioForPlayback,
  configureAudioForRecording,
  getMicrophonePermission,
  requestMicrophonePermission,
} from "./permissions";
import {
  deleteRecording as removeRecordingFile,
  hasEnoughRecordingDiskSpace,
  listRecordings,
  MAX_RECORDING_DURATION_MILLIS,
  persistRecording,
  renameRecording as renameRecordingFile,
} from "./recordings";
import type {
  MicrophoneRecording,
  MicrophoneRecordingStatus,
  RecordingFailure,
  SavedRecording,
} from "./types";

export function useMicrophoneRecording(
  options: RecordingOptions = defaultRecordingOptions,
): MicrophoneRecording {
  const { t } = useTranslation();
  const liveActivityTitle = t("record.liveActivityTitle");
  const stopLabel = t("record.stop");
  const recorder = useAudioRecorder(options);
  const [permission, setPermission] = useState<MicrophoneRecordingStatus["permission"]>(
    "undetermined",
  );
  const [isRecording, setIsRecording] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [savedUri, setSavedUri] = useState<string | null>(null);
  const [durationMillis, setDurationMillis] = useState(0);
  const [savedDurationMillis, setSavedDurationMillis] = useState(0);
  const [error, setError] = useState<RecordingFailure | null>(null);
  const [recordings, setRecordings] = useState<readonly SavedRecording[]>([]);
  const recordingStartedAt = useRef<number | null>(null);
  const isRecordingRef = useRef(false);
  const isBusyRef = useRef(false);
  const stoppingRef = useRef(false);

  const refreshRecordings = useCallback(async () => {
    setRecordings(await listRecordings());
  }, []);

  useEffect(() => {
    void refreshRecordings();
  }, [refreshRecordings]);

  useEffect(() => {
    void getMicrophonePermission()
      .then(setPermission)
      .catch((permissionError) => {
        console.warn("[recording] Failed to read microphone permission", permissionError);
      });
  }, []);

  const stopRef = useRef<() => Promise<string | null>>(async () => null);

  useEffect(() => {
    void recoverIdleLiveActivities();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        return;
      }

      if (
        isRecordingRef.current &&
        !recorder.isRecording &&
        !stoppingRef.current
      ) {
        void stopRef.current();
        return;
      }

      if (isRecordingRef.current) {
        void ensureRecordingLiveActivity();
        return;
      }

      if (!recorder.isRecording && !isBusyRef.current) {
        void recoverIdleLiveActivities();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [recorder]);

  useEffect(() => {
    if (!isRecording || recordingStartedAt.current == null) {
      return;
    }

    const syncDuration = () => {
      if (recordingStartedAt.current == null) {
        return;
      }

      const elapsed = Date.now() - recordingStartedAt.current;
      if (elapsed >= MAX_RECORDING_DURATION_MILLIS) {
        setDurationMillis(MAX_RECORDING_DURATION_MILLIS);
        void stopRef.current();
        return;
      }

      setDurationMillis(elapsed);
    };

    syncDuration();
    void ensureRecordingLiveActivity();

    const durationId = setInterval(syncDuration, 250);
    const ensureId = setInterval(() => {
      void ensureRecordingLiveActivity();
    }, 1000);
    const appStateSubscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        syncDuration();
        void ensureRecordingLiveActivity();
      }
    });

    return () => {
      clearInterval(durationId);
      clearInterval(ensureId);
      appStateSubscription.remove();
    };
  }, [isRecording]);

  const requestPermission = useCallback(async () => {
    const granted = await requestMicrophonePermission();
    setPermission(granted ? "granted" : "denied");
    return granted;
  }, []);

  const start = useCallback(async () => {
    if (isBusyRef.current || isRecordingRef.current || recorder.isRecording) {
      return;
    }

    isBusyRef.current = true;
    setIsBusy(true);
    setError(null);
    try {
      if (permission !== "granted") {
        const granted = await requestPermission();
        if (!granted) {
          return;
        }
      }

      setSavedUri(null);
      setSavedDurationMillis(0);

      if (!hasEnoughRecordingDiskSpace()) {
        setError("storage");
        return;
      }

      if (AppState.currentState !== "active") {
        throw new Error("Recording can only be started while the app is active");
      }

      await configureAudioForRecording();
      await recorder.prepareToRecordAsync({
        ...options,
        isMeteringEnabled: true,
      });
      recorder.record();

      if (!recorder.isRecording) {
        throw new Error("Recorder did not enter the recording state");
      }

      const startedAt = Date.now();
      recordingStartedAt.current = startedAt;
      isRecordingRef.current = true;
      setIsRecording(true);
      setDurationMillis(0);

      try {
        await presentRecordingLiveActivity({
          startedAt,
          title: liveActivityTitle,
          stopLabel,
        });
      } catch (activityError) {
        console.warn(
          "[recording] ActivityKit failed; recording continues",
          activityError,
        );
      }
    } catch (startError) {
      console.error("[recording] Failed to start recorder", startError);
      isRecordingRef.current = false;
      recordingStartedAt.current = null;
      setIsRecording(false);
      setError("start");
    } finally {
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }, [liveActivityTitle, options, permission, recorder, requestPermission, stopLabel]);

  const stop = useCallback(async () => {
    if (stoppingRef.current) {
      return null;
    }

    if (!isRecordingRef.current && !recorder.isRecording) {
      await dismissRecordingLiveActivities();
      return null;
    }

    stoppingRef.current = true;
    isBusyRef.current = true;
    setIsBusy(true);
    setError(null);

    try {
      try {
        await recorder.stop();
      } catch (stopError) {
        console.error("[recording] Failed to stop recorder", stopError);
        if (recorder.isRecording) {
          setError("stop");
          return null;
        }
      }

      const uri = recorder.uri;
      const elapsed = Math.min(
        MAX_RECORDING_DURATION_MILLIS,
        recordingStartedAt.current != null
          ? Date.now() - recordingStartedAt.current
          : durationMillis,
      );

      isRecordingRef.current = false;
      setIsRecording(false);
      setDurationMillis(0);
      recordingStartedAt.current = null;
      setSavedDurationMillis(elapsed);

      let preservedUri: string | null = null;

      if (!uri) {
        setSavedUri(null);
      } else {
        try {
          const saved = await persistRecording({
            sourceUri: uri,
            durationMillis: elapsed,
          });
          preservedUri = saved.uri;
          setSavedUri(saved.uri);
          setRecordings(await listRecordings());
        } catch (persistError) {
          console.warn("[recording] Failed to catalog take; keeping file", persistError);
          preservedUri = uri;
          setSavedUri(uri);
          await refreshRecordings();
        }
      }

      await dismissRecordingLiveActivities();

      try {
        await configureAudioForPlayback();
      } catch (playbackModeError) {
        console.warn("[recording] Failed to reset audio mode after stop", playbackModeError);
      }

      return preservedUri;
    } catch (stopError) {
      console.error("[recording] Failed to finalize recording", stopError);
      setError("stop");
      if (!recorder.isRecording) {
        isRecordingRef.current = false;
        setIsRecording(false);
        await dismissRecordingLiveActivities();
      }
      return null;
    } finally {
      stoppingRef.current = false;
      isBusyRef.current = false;
      setIsBusy(false);
    }
  }, [durationMillis, recorder, refreshRecordings]);

  stopRef.current = stop;

  const pause = useCallback(() => {
    recorder.pause();
  }, [recorder]);

  const getLevel = useCallback(() => {
    if (!isRecordingRef.current) {
      return 0;
    }

    return meteringToLevel(recorder.getStatus().metering);
  }, [recorder]);

  const deleteRecording = useCallback(
    async (id: string) => {
      const target = recordings.find((recording) => recording.id === id);
      removeRecordingFile(id);

      if (target != null && savedUri === target.uri) {
        setSavedUri(null);
        setSavedDurationMillis(0);
      }

      setRecordings(await listRecordings());
    },
    [recordings, savedUri],
  );

  const renameRecording = useCallback(
    async (id: string, name: string) => {
      renameRecordingFile(id, name);
      setRecordings(await listRecordings());
    },
    [],
  );

  const status = useMemo(
    (): MicrophoneRecordingStatus => ({
      permission,
      isRecording,
      isBusy,
      durationMillis: isRecording ? durationMillis : savedDurationMillis,
      uri: savedUri,
      canRecord: permission === "granted" || permission === "undetermined",
      error,
    }),
    [
      permission,
      isRecording,
      isBusy,
      durationMillis,
      savedDurationMillis,
      savedUri,
      error,
    ],
  );

  return {
    status,
    recordings,
    requestPermission,
    start,
    stop,
    pause,
    getLevel,
    deleteRecording,
    renameRecording,
    refreshRecordings,
  };
}
