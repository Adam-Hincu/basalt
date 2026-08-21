export { defaultRecordingOptions } from "./options";
export {
  configureAudioForRecording,
  getMicrophonePermission,
  requestMicrophonePermission,
} from "./permissions";
export type {
  MicrophoneRecording,
  MicrophoneRecordingControls,
  MicrophoneRecordingStatus,
  RecordingPermissionStatus,
  RecordingPlayback,
  RecordingPlaybackControls,
  RecordingPlaybackStatus,
} from "./types";
export { RecordingProvider, useRecording } from "./recording-context";
export { useMicrophoneRecording } from "./use-microphone-recording";
export { useRecordingLiveActivity } from "./use-recording-live-activity";
export { useRecordingPlayback } from "./use-recording-playback";
