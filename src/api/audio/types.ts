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
  durationMillis: number;
  uri: string | null;
  canRecord: boolean;
  error: RecordingFailure | null;
};

export type SavedRecording = {
  id: string;
  uri: string;
  name: string;
  durationMillis: number;
  createdAt: number;
};

export type MicrophoneRecordingControls = {
  requestPermission: () => Promise<boolean>;
  start: () => Promise<void>;
  stop: () => Promise<string | null>;
  pause: () => void;
  refreshRecordings: () => Promise<void>;
};

export type MicrophoneRecording = {
  status: MicrophoneRecordingStatus;
  recordings: readonly SavedRecording[];
} & MicrophoneRecordingControls;

export type RecordingPlaybackStatus = {
  playing: boolean;
  currentTime: number;
  duration: number;
  isLoaded: boolean;
};

export type RecordingPlaybackControls = {
  play: (uri?: string) => void;
  pause: () => void;
  replay: () => void;
};

export type RecordingPlayback = {
  status: RecordingPlaybackStatus;
  isReady: boolean;
} & RecordingPlaybackControls;
