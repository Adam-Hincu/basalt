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
  storage: "record.statusStorageFailed",
} as const;

export type RecordingFailure = keyof typeof recordingFailureMessageKey;

export type MicrophoneRecordingStatus = {
  permission: RecordingPermissionStatus;
  isRecording: boolean;
  isBusy: boolean;
  /** Epoch ms when the active take began; null when not recording. */
  startedAt: number | null;
  durationMillis: number;
  uri: string | null;
  canRecord: boolean;
  error: RecordingFailure | null;
};

export type MicrophoneRecordingControls = {
  requestPermission: () => Promise<boolean>;
  start: () => Promise<void>;
  stop: () => Promise<string | null>;
  pause: () => void;
  /** Current microphone amplitude 0…1. Samples native metering at call time. */
  getLevel: () => number;
  deleteRecording: (id: string) => Promise<void>;
  renameRecording: (id: string, name: string) => Promise<void>;
  toggleNotePinned: (id: string) => Promise<void>;
  refreshRecordings: () => Promise<void>;
};

export type MicrophoneRecording = {
  status: MicrophoneRecordingStatus;
  recordings: readonly SavedRecording[];
  notes: readonly NoteSummary[];
  /** False until the first catalog read finishes (empty vs still loading). */
  notesReady: boolean;
} & MicrophoneRecordingControls;

export type RecordingPlaybackStatus = {
  playing: boolean;
  currentTime: number;
  duration: number;
  isLoaded: boolean;
  isBusy: boolean;
};

export type RecordingPlaybackControls = {
  play: (uri?: string) => void;
  pause: () => void;
  replay: () => void;
  seek: (seconds: number) => void;
};

export type RecordingPlayback = {
  status: RecordingPlaybackStatus;
  isReady: boolean;
} & RecordingPlaybackControls;
