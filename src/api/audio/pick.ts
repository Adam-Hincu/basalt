import * as DocumentPicker from "expo-document-picker";

import { deleteFile } from "../files";
import {
  AudioFileError,
  displayNameFromFileName,
  isSupportedAudioFileName,
  isSupportedAudioMime,
  SUPPORTED_AUDIO_PICKER_TYPES,
} from "./format";
import { importAudio, type IngestedAudio } from "./ingest";

export type PickedAudio = {
  uri: string;
  name: string;
  mimeType?: string;
};

function isSupportedPick(name: string, mimeType?: string): boolean {
  if (isSupportedAudioFileName(name)) {
    return true;
  }

  return mimeType != null && isSupportedAudioMime(mimeType);
}

/** Opens the Files picker, limited to Gemini-native audio types plus `.m4a`. */
export async function pickAudioFromFiles(): Promise<PickedAudio | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: [...SUPPORTED_AUDIO_PICKER_TYPES],
    copyToCacheDirectory: true,
    multiple: false,
  });

  if (result.canceled) {
    return null;
  }

  const asset = result.assets[0];
  if (!asset?.uri) {
    throw new AudioFileError("missing", "Audio source is missing");
  }

  return {
    uri: asset.uri,
    name: asset.name,
    mimeType: asset.mimeType,
  };
}

/**
 * Pick an audio file from Files and store it in the notes library,
 * the same path as a finished microphone recording.
 */
export async function importAudioFromFiles(options?: {
  /** Called after a file is chosen, before it is copied into the library. */
  onPicked?: () => void;
}): Promise<IngestedAudio | null> {
  const picked = await pickAudioFromFiles();
  if (!picked) {
    return null;
  }

  options?.onPicked?.();

  if (!isSupportedPick(picked.name, picked.mimeType)) {
    deleteFile(picked.uri);
    throw new AudioFileError("unsupported", "Audio format is not supported");
  }

  try {
    return await importAudio({
      sourceUri: picked.uri,
      name: displayNameFromFileName(picked.name) || undefined,
      mimeType: picked.mimeType,
      mode: "move",
    });
  } catch (error) {
    deleteFile(picked.uri);
    throw error;
  }
}
