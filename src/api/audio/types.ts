import type { NoteSummary } from "./note-meta";

export type SavedRecording = {
  id: string;
  uri: string;
  name: string;
  durationMillis: number;
  sizeBytes: number;
  createdAt: number;
};

export type RecordingPermissionStatus = "undetermined" | "granted" | "denied";

/** i18n keys for recording failures; add entries here when introducing new failure reasons. */
export const recordingFailureMessageKey = {
  start: "record.statusStartFailed",
  stop: "record.statusStopFailed",
  resume: "record.statusResumeFailed",
  pause: "record.statusPauseFailed",
  storage: "record.statusStorageFailed",
  save: "record.statusSaveFailed",
  load: "notes.loadFailed",
} as const;

export const recordingFailureTitleKey = {
  start: "record.failedTitle",
  stop: "record.failedTitle",
  resume: "record.failedTitle",
  pause: "record.failedTitle",
  storage: "record.failedTitle",
  save: "record.failedTitle",
  load: "notes.loadFailedTitle",
} as const;

export type RecordingFailure = keyof typeof recordingFailureMessageKey;

export type StopRecordingResult = {
  /** False when the native recorder is still capturing. */
  ended: boolean;
  uri: string | null;
};

export type RecordingPendingControl = "pause" | "resume" | "stop";

export type MicrophoneRecordingStatus = {
  permission: RecordingPermissionStatus;
  isRecording: boolean;
  isPaused: boolean;
  isBusy: boolean;
  /** In-flight pause, resume, or stop — used to keep the matching control on a spinner. */
  pendingControl: RecordingPendingControl | null;
  /** Epoch ms when the active take began; null when not recording. */
  startedAt: number | null;
  durationMillis: number;
  uri: string | null;
  canRecord: boolean;
  error: RecordingFailure | null;
};

export type MicrophoneRecordingControls = {
  requestPermission: () => Promise<boolean>;
  /** Re-reads mic permission without prompting — call when returning from Settings. */
  refreshPermission: () => Promise<RecordingPermissionStatus>;
  start: () => Promise<void>;
  stop: () => Promise<StopRecordingResult>;
  pause: () => Promise<boolean>;
  resume: () => Promise<boolean>;
  /** Current microphone amplitude 0…1. Samples native metering at call time. */
  getLevel: () => number;
  deleteRecording: (id: string) => Promise<void>;
  clearTrash: () => Promise<void>;
  moveToTrash: (id: string) => Promise<void>;
  restoreFromTrash: (id: string) => Promise<void>;
  renameRecording: (id: string, name: string) => Promise<void>;
  toggleNotePinned: (id: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
  refreshTrash: () => Promise<void>;
  clearError: () => void;
};

export type MicrophoneRecording = {
  status: MicrophoneRecordingStatus;
  recordings: readonly SavedRecording[];
  notes: readonly NoteSummary[];
  /** False until the first catalog read finishes (empty vs still loading). */
  notesReady: boolean;
  trashNotes: readonly NoteSummary[];
  /** False until the first trash catalog read finishes. */
  trashNotesReady: boolean;
} & MicrophoneRecordingControls;

export type RecordingPlaybackStatus = {
  playing: boolean;
  currentTime: number;
  duration: number;
  isLoaded: boolean;
  isBusy: boolean;
  error: boolean;
};

export type RecordingPlaybackControls = {
  play: (uri?: string) => void;
  pause: () => void;
  replay: () => void;
  seek: (seconds: number) => void;
  clearError: () => void;
};

export type RecordingPlayback = {
  status: RecordingPlaybackStatus;
  isReady: boolean;
} & RecordingPlaybackControls;
