import {
  AudioQuality,
  IOSOutputFormat,
  type RecordingOptions,
} from "expo-audio";

/** Minimum free disk space required before starting a recording. */
export const MIN_RECORDING_FREE_DISK_BYTES = 150 * 1024 * 1024;

/** AAC-LC in an MPEG-4 (.m4a) container. */
export const defaultRecordingOptions: RecordingOptions = {
  extension: ".m4a",
  sampleRate: 44_100,
  numberOfChannels: 2,
  bitRate: 128_000,
  directory: "document",
  ios: {
    extension: ".m4a",
    sampleRate: 44_100,
    outputFormat: IOSOutputFormat.MPEG4AAC,
    audioQuality: AudioQuality.HIGH,
    linearPCMBitDepth: 16,
    linearPCMIsBigEndian: false,
    linearPCMIsFloat: false,
  },
  android: {
    extension: ".m4a",
    sampleRate: 44_100,
    outputFormat: "mpeg4",
    audioEncoder: "aac",
  },
  web: {
    mimeType: "audio/mp4",
    bitsPerSecond: 128_000,
  },
};
