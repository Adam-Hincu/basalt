export type RecordingPermissionStatus = "undetermined" | "granted" | "denied";

export type MicrophoneRecordingStatus = {
  permission: RecordingPermissionStatus;
  isRecording: boolean;
  isBusy: boolean;
  durationMillis: number;
  uri: string | null;
  canRecord: boolean;
};

export type MicrophoneRecordingControls = {
  requestPermission: () => Promise<boolean>;
  start: () => Promise<void>;
  stop: () => Promise<string | null>;
  pause: () => void;
};

export type MicrophoneRecording = {
  status: MicrophoneRecordingStatus;
} & MicrophoneRecordingControls;

export type RecordingPlaybackStatus = {
  playing: boolean;
  currentTime: number;
  duration: number;
  isLoaded: boolean;
};

export type RecordingPlaybackControls = {
  play: () => void;
  pause: () => void;
  replay: () => void;
};

export type RecordingPlayback = {
  status: RecordingPlaybackStatus;
  isReady: boolean;
} & RecordingPlaybackControls;
