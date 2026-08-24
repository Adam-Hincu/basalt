import {
    useAudioRecorder,
    type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useTranslation } from "@/i18n";

import { cancelGenerationForNote } from "@/api/gemini/generate-with-media";
import {
    dismissRecordingLiveActivities,
    ensureRecordingLiveActivity,
    presentRecordingLiveActivity,
    recoverIdleLiveActivities,
} from "./live-activity";
import { meteringToLevel } from "./metering";
import { compareNoteSummaries, type NoteSummary } from "./note-meta";
import { defaultRecordingOptions } from "./options";
import {
    configureAudioForPlayback,
    configureAudioForRecording,
    getMicrophonePermission,
    requestMicrophonePermission,
    waitForActiveAppState,
} from "./permissions";
import {
    hasEnoughRecordingDiskSpace,
    listNotes,
    listNotesPage,
    MAX_RECORDING_DURATION_MILLIS,
    NOTES_LIST_PAGE_SIZE,
    persistRecording,
    deleteRecording as removeRecordingFile,
    renameRecording as renameRecordingFile,
    updateNote,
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
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [durationMillis, setDurationMillis] = useState(0);
  const [savedDurationMillis, setSavedDurationMillis] = useState(0);
  const [error, setError] = useState<RecordingFailure | null>(null);
  const [recordings, setRecordings] = useState<readonly SavedRecording[]>([]);
  const [notes, setNotes] = useState<readonly NoteSummary[]>([]);
  const [notesReady, setNotesReady] = useState(false);
  const recordingStartedAt = useRef<number | null>(null);
  const isRecordingRef = useRef(false);
  const isBusyRef = useRef(false);
  const stoppingRef = useRef(false);
  const refreshGenerationRef = useRef(0);
  const catalogLoadedRef = useRef(false);

  const applyNotes = useCallback((nextNotes: readonly NoteSummary[]) => {
    setNotes(nextNotes);
    setRecordings(
      nextNotes.map((note) => ({
        id: note.id,
        uri: note.audio ?? "",
        name: note["recording-file-name"],
        durationMillis: note.durationMillis,
        sizeBytes: note.sizeBytes,
        createdAt: note.createdAt,
      })),
    );
  }, []);

  const refreshRecordings = useCallback(async () => {
    const generation = ++refreshGenerationRef.current;

    try {
      if (!catalogLoadedRef.current) {
        const preview = await listNotesPage(NOTES_LIST_PAGE_SIZE);
        if (generation !== refreshGenerationRef.current) {
          return;
        }

        applyNotes(preview.notes);
        catalogLoadedRef.current = true;
        setNotesReady(true);

        if (preview.total > preview.notes.length) {
          const nextNotes = await listNotes();
          if (generation !== refreshGenerationRef.current) {
            return;
          }
          applyNotes(nextNotes);
        }
        return;
      }

      const nextNotes = await listNotes();
      if (generation !== refreshGenerationRef.current) {
        return;
      }
      applyNotes(nextNotes);
    } catch (error) {
      console.warn("[recording] Failed to list notes", error);
      if (generation === refreshGenerationRef.current) {
        catalogLoadedRef.current = true;
        setNotesReady(true);
      }
    }
  }, [applyNotes]);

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
    if (!isRecording || startedAt == null) {
      return;
    }

    const syncDuration = () => {
      const wall = Date.now() - startedAt;
      const native = recorder.getStatus().durationMillis;
      const elapsed = Math.min(
        MAX_RECORDING_DURATION_MILLIS,
        Math.max(wall, Number.isFinite(native) ? native : 0),
      );

      if (elapsed >= MAX_RECORDING_DURATION_MILLIS) {
        setDurationMillis(MAX_RECORDING_DURATION_MILLIS);
        void stopRef.current();
        return;
      }

      setDurationMillis(elapsed);
    };

    syncDuration();
    void ensureRecordingLiveActivity();

    const durationId = setInterval(syncDuration, 100);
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
  }, [isRecording, recorder, startedAt]);

  const requestPermission = useCallback(async () => {
    const granted = await requestMicrophonePermission();
    setPermission(granted ? "granted" : "denied");
    return granted;
  }, []);

  const start = useCallback(async () => {
    if (isBusyRef.current || isRecordingRef.current) {
      return;
    }

    isBusyRef.current = true;
    setIsBusy(true);
    setError(null);
    try {
      if (permission !== "granted") {
        const granted = await requestPermission();
        if (!granted) {
          setError("start");
          return;
        }
      }

      setSavedUri(null);
      setSavedDurationMillis(0);

      if (!hasEnoughRecordingDiskSpace()) {
        setError("storage");
        return;
      }

      await waitForActiveAppState();

      // Clear a stuck native session so prepare/record can run again.
      if (recorder.isRecording || recorder.getStatus().isRecording) {
        try {
          await recorder.stop();
        } catch (resetError) {
          console.warn("[recording] Failed to reset stuck recorder", resetError);
        }
      }

      await configureAudioForRecording();
      await recorder.prepareToRecordAsync({
        ...options,
        isMeteringEnabled: true,
      });
      recorder.record();

      let ready =
        recorder.isRecording || recorder.getStatus().isRecording;
      if (!ready) {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 75);
        });
        ready =
          recorder.isRecording || recorder.getStatus().isRecording;
      }

      if (!ready) {
        throw new Error("Recorder did not enter the recording state");
      }

      const beganAt = Date.now();
      recordingStartedAt.current = beganAt;
      isRecordingRef.current = true;
      setStartedAt(beganAt);
      setIsRecording(true);
      setDurationMillis(0);

      try {
        await presentRecordingLiveActivity({
          startedAt: beganAt,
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
      setStartedAt(null);
      setIsRecording(false);
      setError("start");
      try {
        if (recorder.isRecording || recorder.getStatus().isRecording) {
          await recorder.stop();
        }
      } catch {
        // Best-effort cleanup after a failed start.
      }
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
      setStartedAt(null);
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
          await refreshRecordings();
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
        recordingStartedAt.current = null;
        setStartedAt(null);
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
      applyNotes(notes.filter((note) => note.id !== id));

      try {
        await cancelGenerationForNote(id);
        removeRecordingFile(id);

        if (target != null && savedUri === target.uri) {
          setSavedUri(null);
          setSavedDurationMillis(0);
        }
      } catch (error) {
        console.warn("[recording] Failed to delete note", error);
        await refreshRecordings();
      }
    },
    [applyNotes, notes, recordings, refreshRecordings, savedUri],
  );

  const renameRecording = useCallback(
    async (id: string, name: string) => {
      renameRecordingFile(id, name);
      await refreshRecordings();
    },
    [refreshRecordings],
  );

  const toggleNotePinned = useCallback(
    async (id: string) => {
      const current = notes.find((note) => note.id === id);
      if (!current) {
        return;
      }

      const pinned = !current.pinned;
      applyNotes(
        [...notes]
          .map((note) => (note.id === id ? { ...note, pinned } : note))
          .sort(compareNoteSummaries),
      );

      try {
        updateNote(id, { pinned });
      } catch (error) {
        console.warn("[recording] Failed to pin note", error);
        await refreshRecordings();
      }
    },
    [applyNotes, notes, refreshRecordings],
  );

  const status = useMemo(
    (): MicrophoneRecordingStatus => ({
      permission,
      isRecording,
      isBusy,
      startedAt: isRecording ? startedAt : null,
      durationMillis: isRecording ? durationMillis : savedDurationMillis,
      uri: savedUri,
      canRecord: permission === "granted" || permission === "undetermined",
      error,
    }),
    [
      permission,
      isRecording,
      isBusy,
      startedAt,
      durationMillis,
      savedDurationMillis,
      savedUri,
      error,
    ],
  );

  return {
    status,
    recordings,
    notes,
    notesReady,
    requestPermission,
    start,
    stop,
    pause,
    getLevel,
    deleteRecording,
    renameRecording,
    toggleNotePinned,
    refreshRecordings,
  };
}
