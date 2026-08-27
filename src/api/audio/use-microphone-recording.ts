import {
    useAudioRecorder,
    type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AppState } from "react-native";

import { useTranslation } from "@/i18n";

import { cancelGenerationForNote } from "@/api/gemini/generate-with-media";
import { AudioFileError } from "./format";
import { persistRecording } from "./ingest";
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
    listTrashNotes,
    listTrashNotesPage,
    MAX_RECORDING_DURATION_MILLIS,
    NOTES_LIST_PAGE_SIZE,
    deleteRecording as removeRecordingFile,
    moveRecordingToTrash,
    restoreRecordingFromTrash,
    renameRecording as renameRecordingFile,
    updateNote,
} from "./recordings";
import type {
    MicrophoneRecording,
    MicrophoneRecordingStatus,
    RecordingFailure,
    RecordingPendingControl,
    RecordingPermissionStatus,
    SavedRecording,
    StopRecordingResult,
} from "./types";

function nativeIsRecording(
  recorder: ReturnType<typeof useAudioRecorder>,
): boolean {
  return recorder.isRecording || recorder.getStatus().isRecording;
}

function waitForPaint(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

async function refreshNotesCatalog(input: {
  generation: number;
  currentGeneration: () => number;
  firstLoad: boolean;
  listPage: (limit: number) => Promise<{
    notes: NoteSummary[];
    total: number;
  }>;
  listAll: () => Promise<NoteSummary[]>;
  apply: (notes: readonly NoteSummary[]) => void;
  onReady: () => void;
  onError?: () => void;
}): Promise<void> {
  try {
    if (input.firstLoad) {
      const preview = await input.listPage(NOTES_LIST_PAGE_SIZE);
      if (input.generation !== input.currentGeneration()) {
        return;
      }

      input.apply(preview.notes);
      input.onReady();

      if (preview.total > preview.notes.length) {
        const nextNotes = await input.listAll();
        if (input.generation !== input.currentGeneration()) {
          return;
        }
        input.apply(nextNotes);
      }
      return;
    }

    const nextNotes = await input.listAll();
    if (input.generation !== input.currentGeneration()) {
      return;
    }
    input.apply(nextNotes);
  } catch (error) {
    console.warn("[recording] Failed to list notes", error);
    if (input.generation === input.currentGeneration()) {
      input.onError?.();
      input.onReady();
    }
  }
}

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
  const [isPaused, setIsPaused] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [pendingControl, setPendingControl] =
    useState<RecordingPendingControl | null>(null);
  const [savedUri, setSavedUri] = useState<string | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [durationMillis, setDurationMillis] = useState(0);
  const [savedDurationMillis, setSavedDurationMillis] = useState(0);
  const [error, setError] = useState<RecordingFailure | null>(null);
  const [recordings, setRecordings] = useState<readonly SavedRecording[]>([]);
  const [notes, setNotes] = useState<readonly NoteSummary[]>([]);
  const [notesReady, setNotesReady] = useState(false);
  const [trashNotes, setTrashNotes] = useState<readonly NoteSummary[]>([]);
  const [trashNotesReady, setTrashNotesReady] = useState(false);
  const recordingStartedAt = useRef<number | null>(null);
  const elapsedMillisRef = useRef(0);
  const isRecordingRef = useRef(false);
  const isPausedRef = useRef(false);
  const isBusyRef = useRef(false);
  const stoppingRef = useRef(false);
  const pendingControlRef = useRef<RecordingPendingControl | null>(null);
  const refreshGenerationRef = useRef(0);
  const catalogLoadedRef = useRef(false);
  const trashRefreshGenerationRef = useRef(0);
  const trashCatalogLoadedRef = useRef(false);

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
    await refreshNotesCatalog({
      generation,
      currentGeneration: () => refreshGenerationRef.current,
      firstLoad: !catalogLoadedRef.current,
      listPage: listNotesPage,
      listAll: listNotes,
      apply: applyNotes,
      onReady: () => {
        catalogLoadedRef.current = true;
        setNotesReady(true);
      },
      onError: () => setError("load"),
    });
  }, [applyNotes]);

  const refreshTrash = useCallback(async () => {
    const generation = ++trashRefreshGenerationRef.current;
    await refreshNotesCatalog({
      generation,
      currentGeneration: () => trashRefreshGenerationRef.current,
      firstLoad: !trashCatalogLoadedRef.current,
      listPage: listTrashNotesPage,
      listAll: listTrashNotes,
      apply: setTrashNotes,
      onReady: () => {
        trashCatalogLoadedRef.current = true;
        setTrashNotesReady(true);
      },
      onError: () => setError("load"),
    });
  }, []);

  useEffect(() => {
    void refreshRecordings();
  }, [refreshRecordings]);

  useEffect(() => {
    const refresh = () => {
      void getMicrophonePermission()
        .then(setPermission)
        .catch((permissionError) => {
          console.warn("[recording] Failed to read microphone permission", permissionError);
        });
    };

    refresh();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        refresh();
      }
    });

    return () => {
      subscription.remove();
    };
  }, []);

  const stopRef = useRef<() => Promise<StopRecordingResult>>(async () => ({
    ended: true,
    uri: null,
  }));

  useEffect(() => {
    void recoverIdleLiveActivities();

    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        return;
      }

      if (
        isRecordingRef.current &&
        !isPausedRef.current &&
        !nativeIsRecording(recorder) &&
        !stoppingRef.current
      ) {
        void stopRef.current();
        return;
      }

      if (isRecordingRef.current) {
        void ensureRecordingLiveActivity();
        return;
      }

      if (!nativeIsRecording(recorder) && !isBusyRef.current) {
        void recoverIdleLiveActivities();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [recorder]);

  useEffect(() => {
    if (!isRecording || isPaused || startedAt == null) {
      return;
    }

    const syncDuration = () => {
      if (
        isPausedRef.current ||
        stoppingRef.current ||
        !isRecordingRef.current
      ) {
        return;
      }

      const wall =
        recordingStartedAt.current != null
          ? Date.now() - recordingStartedAt.current
          : elapsedMillisRef.current;
      const native = recorder.getStatus().durationMillis;
      const elapsed = Math.min(
        MAX_RECORDING_DURATION_MILLIS,
        Math.max(
          wall,
          Number.isFinite(native) ? native : 0,
          elapsedMillisRef.current,
        ),
      );

      elapsedMillisRef.current = elapsed;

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
  }, [isPaused, isRecording, recorder, startedAt]);

  const refreshPermission = useCallback(async (): Promise<RecordingPermissionStatus> => {
    try {
      const next = await getMicrophonePermission();
      setPermission(next);
      return next;
    } catch (permissionError) {
      console.warn("[recording] Failed to read microphone permission", permissionError);
      return "undetermined";
    }
  }, []);

  const requestPermission = useCallback(async () => {
    const next = await requestMicrophonePermission();
    setPermission(next);
    return next === "granted";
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
      elapsedMillisRef.current = 0;
      isRecordingRef.current = true;
      isPausedRef.current = false;
      pendingControlRef.current = null;
      setStartedAt(beganAt);
      setIsRecording(true);
      setIsPaused(false);
      setPendingControl(null);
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
      isPausedRef.current = false;
      pendingControlRef.current = null;
      elapsedMillisRef.current = 0;
      recordingStartedAt.current = null;
      setStartedAt(null);
      setIsRecording(false);
      setIsPaused(false);
      setPendingControl(null);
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

  const stop = useCallback(async (): Promise<StopRecordingResult> => {
    if (stoppingRef.current) {
      return { ended: false, uri: null };
    }

    if (!isRecordingRef.current && !nativeIsRecording(recorder)) {
      await dismissRecordingLiveActivities();
      return { ended: true, uri: null };
    }

    stoppingRef.current = true;
    pendingControlRef.current = "stop";
    isBusyRef.current = true;
    setPendingControl("stop");
    setIsBusy(true);
    setError(null);

    const elapsed = Math.min(
      MAX_RECORDING_DURATION_MILLIS,
      isPausedRef.current
        ? elapsedMillisRef.current
        : Math.max(
            recordingStartedAt.current != null
              ? Date.now() - recordingStartedAt.current
              : elapsedMillisRef.current,
            elapsedMillisRef.current,
          ),
    );

    try {
      await waitForPaint();

      try {
        await recorder.stop();
      } catch (stopError) {
        console.error("[recording] Failed to stop recorder", stopError);
        if (nativeIsRecording(recorder)) {
          setError("stop");
          return { ended: false, uri: null };
        }
      }

      const uri = recorder.uri;

      isRecordingRef.current = false;
      isPausedRef.current = false;
      elapsedMillisRef.current = 0;
      setIsRecording(false);
      setIsPaused(false);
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
          setError(
            persistError instanceof AudioFileError && persistError.code === "storage"
              ? "storage"
              : "save",
          );
          await refreshRecordings();
        }
      }

      await dismissRecordingLiveActivities();

      try {
        await configureAudioForPlayback();
      } catch (playbackModeError) {
        console.warn("[recording] Failed to reset audio mode after stop", playbackModeError);
      }

      return { ended: true, uri: preservedUri };
    } catch (stopError) {
      console.error("[recording] Failed to finalize recording", stopError);
      setError("stop");
      if (nativeIsRecording(recorder)) {
        return { ended: false, uri: null };
      }

      isRecordingRef.current = false;
      isPausedRef.current = false;
      elapsedMillisRef.current = 0;
      recordingStartedAt.current = null;
      setStartedAt(null);
      setIsRecording(false);
      setIsPaused(false);
      await dismissRecordingLiveActivities();
      return { ended: true, uri: null };
    } finally {
      stoppingRef.current = false;
      isBusyRef.current = false;
      if (pendingControlRef.current === "stop") {
        pendingControlRef.current = null;
        setPendingControl(null);
      }
      setIsBusy(false);
    }
  }, [recorder, refreshRecordings]);

  stopRef.current = stop;

  const pause = useCallback(async (): Promise<boolean> => {
    if (
      !isRecordingRef.current ||
      isPausedRef.current ||
      isBusyRef.current ||
      stoppingRef.current ||
      pendingControlRef.current != null
    ) {
      return false;
    }

    pendingControlRef.current = "pause";
    setPendingControl("pause");

    try {
      await waitForPaint();

      if (stoppingRef.current || pendingControlRef.current !== "pause") {
        return false;
      }

      const wall =
        recordingStartedAt.current != null
          ? Date.now() - recordingStartedAt.current
          : elapsedMillisRef.current;
      const native = recorder.getStatus().durationMillis;
      const elapsed = Math.min(
        MAX_RECORDING_DURATION_MILLIS,
        Math.max(
          wall,
          Number.isFinite(native) ? native : 0,
          elapsedMillisRef.current,
        ),
      );

      if (nativeIsRecording(recorder)) {
        try {
          recorder.pause();
        } catch (pauseError) {
          console.warn("[recording] Failed to pause recorder", pauseError);
          setError("pause");
          return false;
        }

        if (nativeIsRecording(recorder)) {
          console.warn("[recording] Pause did not leave the recording state");
          setError("pause");
          return false;
        }
      }

      elapsedMillisRef.current = elapsed;
      isPausedRef.current = true;
      setDurationMillis(elapsed);
      setIsPaused(true);
      return true;
    } finally {
      if (pendingControlRef.current === "pause") {
        pendingControlRef.current = null;
        setPendingControl(null);
      }
    }
  }, [recorder]);

  const resume = useCallback(async (): Promise<boolean> => {
    if (
      !isRecordingRef.current ||
      !isPausedRef.current ||
      isBusyRef.current ||
      stoppingRef.current ||
      pendingControlRef.current != null
    ) {
      return false;
    }

    pendingControlRef.current = "resume";
    setPendingControl("resume");
    setError(null);

    try {
      await waitForPaint();

      if (stoppingRef.current || pendingControlRef.current !== "resume") {
        return false;
      }

      if (nativeIsRecording(recorder)) {
        const resumedAt = Date.now() - elapsedMillisRef.current;
        recordingStartedAt.current = resumedAt;
        isPausedRef.current = false;
        setStartedAt(resumedAt);
        setIsPaused(false);
        return true;
      }

      await waitForActiveAppState();

      if (
        stoppingRef.current ||
        !isRecordingRef.current ||
        !isPausedRef.current ||
        pendingControlRef.current !== "resume"
      ) {
        return false;
      }

      await configureAudioForRecording();

      if (
        stoppingRef.current ||
        !isRecordingRef.current ||
        !isPausedRef.current ||
        pendingControlRef.current !== "resume"
      ) {
        return false;
      }

      recorder.record();

      let ready = nativeIsRecording(recorder);
      if (!ready) {
        await new Promise<void>((resolve) => {
          setTimeout(resolve, 75);
        });
        ready = nativeIsRecording(recorder);
      }

      if (!ready) {
        throw new Error("Recorder did not resume");
      }

      const resumedAt = Date.now() - elapsedMillisRef.current;
      recordingStartedAt.current = resumedAt;
      isPausedRef.current = false;
      setStartedAt(resumedAt);
      setIsPaused(false);
      return true;
    } catch (resumeError) {
      console.error("[recording] Failed to resume recorder", resumeError);
      setError("resume");
      return false;
    } finally {
      if (pendingControlRef.current === "resume") {
        pendingControlRef.current = null;
        setPendingControl(null);
      }
    }
  }, [recorder]);

  const getLevel = useCallback(() => {
    if (
      !isRecordingRef.current ||
      isPausedRef.current ||
      pendingControlRef.current === "pause" ||
      pendingControlRef.current === "stop"
    ) {
      return 0;
    }

    return meteringToLevel(recorder.getStatus().metering);
  }, [recorder]);

  const deleteRecording = useCallback(
    async (id: string) => {
      const target = recordings.find((recording) => recording.id === id);
      applyNotes(notes.filter((note) => note.id !== id));
      setTrashNotes((current) => current.filter((note) => note.id !== id));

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
        await refreshTrash();
        throw error;
      }
    },
    [applyNotes, notes, recordings, refreshRecordings, refreshTrash, savedUri],
  );

  const clearTrash = useCallback(async () => {
    const ids = trashNotes.map((note) => note.id);
    if (ids.length === 0) {
      return;
    }

    setTrashNotes([]);

    try {
      await Promise.all(ids.map((id) => cancelGenerationForNote(id)));
      for (const id of ids) {
        removeRecordingFile(id);
      }
    } catch (error) {
      console.warn("[recording] Failed to clear trash", error);
      await refreshTrash();
      throw error;
    }
  }, [refreshTrash, trashNotes]);

  const moveToTrash = useCallback(
    async (id: string) => {
      const target = notes.find((note) => note.id === id);
      const recording = recordings.find((item) => item.id === id);
      applyNotes(notes.filter((note) => note.id !== id));
      if (trashCatalogLoadedRef.current && target) {
        setTrashNotes((current) =>
          [...current.filter((note) => note.id !== id), target].sort(
            compareNoteSummaries,
          ),
        );
      }

      try {
        await cancelGenerationForNote(id);
        await moveRecordingToTrash(id);

        if (recording != null && savedUri === recording.uri) {
          setSavedUri(null);
          setSavedDurationMillis(0);
        }
      } catch (error) {
        console.warn("[recording] Failed to move note to trash", error);
        await refreshRecordings();
        await refreshTrash();
        throw error;
      }
    },
    [applyNotes, notes, recordings, refreshRecordings, refreshTrash, savedUri],
  );

  const restoreFromTrash = useCallback(
    async (id: string) => {
      const target = trashNotes.find((note) => note.id === id);
      setTrashNotes((current) => current.filter((note) => note.id !== id));
      if (catalogLoadedRef.current && target) {
        applyNotes(
          [...notes.filter((note) => note.id !== id), target].sort(
            compareNoteSummaries,
          ),
        );
      }

      try {
        await restoreRecordingFromTrash(id);
      } catch (error) {
        console.warn("[recording] Failed to restore note from trash", error);
        await refreshRecordings();
        await refreshTrash();
        throw error;
      }
    },
    [applyNotes, notes, refreshRecordings, refreshTrash, trashNotes],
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
      const libraryNote = notes.find((note) => note.id === id);
      const trashNote = trashNotes.find((note) => note.id === id);
      const current = libraryNote ?? trashNote;
      if (!current) {
        return;
      }

      const pinned = !current.pinned;
      if (libraryNote) {
        applyNotes(
          [...notes]
            .map((note) => (note.id === id ? { ...note, pinned } : note))
            .sort(compareNoteSummaries),
        );
      } else {
        setTrashNotes((currentTrash) =>
          [...currentTrash]
            .map((note) => (note.id === id ? { ...note, pinned } : note))
            .sort(compareNoteSummaries),
        );
      }

      try {
        updateNote(id, { pinned });
      } catch (error) {
        console.warn("[recording] Failed to pin note", error);
        await refreshRecordings();
        await refreshTrash();
        throw error;
      }
    },
    [applyNotes, notes, refreshRecordings, refreshTrash, trashNotes],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const status = useMemo(
    (): MicrophoneRecordingStatus => ({
      permission,
      isRecording,
      isPaused,
      isBusy,
      pendingControl,
      startedAt: isRecording ? startedAt : null,
      durationMillis: isRecording ? durationMillis : savedDurationMillis,
      uri: savedUri,
      canRecord: permission === "granted" || permission === "undetermined",
      error,
    }),
    [
      permission,
      isRecording,
      isPaused,
      isBusy,
      pendingControl,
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
    trashNotes,
    trashNotesReady,
    requestPermission,
    refreshPermission,
    start,
    stop,
    pause,
    resume,
    getLevel,
    deleteRecording,
    clearTrash,
    moveToTrash,
    restoreFromTrash,
    renameRecording,
    toggleNotePinned,
    refreshRecordings,
    refreshTrash,
    clearError,
  };
}
