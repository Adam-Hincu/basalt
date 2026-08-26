import {
  copyFile,
  hasEnoughDiskSpace,
  hasMinimumFreeDiskSpace,
  MIN_FREE_DISK_BYTES,
  moveFile,
} from "../files";
import {
  AudioFileError,
  inspectAudioSource,
  probeAudioDurationMillis,
  DEFAULT_AUDIO_EXTENSION,
  type InspectedAudio,
  type SupportedAudioExtension,
} from "./format";
import {
  allocateRecordingId,
  persistMeta,
  requireDisplayName,
  toSavedRecording,
} from "./library";
import { notifyNoteCatalogChanged } from "./note-catalog-events";
import { createNoteMeta, toNoteSummary } from "./note-meta";
import {
  audioFileName,
  formatRecordingLabel,
  RECORDINGS_DIR,
} from "./note-paths";
import type { SavedRecording } from "./types";

export type AudioOrigin = "recording" | "import";

export type PersistAudioMode = "move" | "copy";

export type PersistAudioInput = {
  sourceUri: string;
  /** `move` consumes the source (recorder temps). `copy` keeps it (imports). */
  mode: PersistAudioMode;
  origin?: AudioOrigin;
  name?: string;
  durationMillis?: number;
  createdAt?: number;
  /**
   * When the source has no recognizable extension, store as this type.
   * Microphone takes pass `.m4a` so a nameless recorder temp still catalogs.
   */
  fallbackExtension?: SupportedAudioExtension;
  /** Hint when the on-disk name has no recognizable extension. */
  mimeType?: string;
};

export type IngestedAudio = SavedRecording & {
  origin: AudioOrigin;
  mimeType: string;
};

function resolveDisplayName(
  input: PersistAudioInput,
  source: InspectedAudio,
  id: string,
): string {
  const named = input.name?.trim();
  if (named) {
    return requireDisplayName(named);
  }

  if (input.origin === "import" && source.displayName) {
    return source.displayName;
  }

  return formatRecordingLabel(id);
}

async function resolveDurationMillis(
  input: PersistAudioInput,
  sourceUri: string,
): Promise<number> {
  if (input.durationMillis != null) {
    return Math.max(0, Math.round(input.durationMillis));
  }

  return probeAudioDurationMillis(sourceUri);
}

function requireDiskSpace(sizeBytes: number): void {
  if (!hasMinimumFreeDiskSpace() || !hasEnoughDiskSpace(sizeBytes)) {
    throw new AudioFileError(
      "storage",
      `Need at least ${MIN_FREE_DISK_BYTES} bytes free to save audio`,
    );
  }
}

/**
 * Saves an audio file into the notes library and writes shared sidecar meta.
 * Used by microphone recording and by importing a file from anywhere.
 */
export async function persistAudio(
  input: PersistAudioInput,
): Promise<IngestedAudio> {
  const source = inspectAudioSource(input.sourceUri, {
    fallbackExtension: input.fallbackExtension,
    mimeType: input.mimeType,
  });
  if (input.mode === "copy") {
    requireDiskSpace(source.sizeBytes);
  }

  const id = allocateRecordingId();
  const destination = {
    path: RECORDINGS_DIR,
    name: audioFileName(id, source.extension),
  };
  const file =
    input.mode === "copy"
      ? await copyFile(source.uri, destination)
      : await moveFile(source.uri, destination);

  const createdAt = input.createdAt ?? file.createdAt ?? source.createdAt ?? Date.now();
  const durationMillis = await resolveDurationMillis(input, file.uri);
  const origin = input.origin ?? (input.mode === "copy" ? "import" : "recording");
  const meta = createNoteMeta({
    id,
    createdAt,
    recordingFileName: resolveDisplayName(input, source, id),
    audioFileName: file.name,
    durationMillis,
  });

  persistMeta(RECORDINGS_DIR, meta, {
    createdAt,
    sizeBytes: file.sizeBytes,
  });
  if (origin === "import") {
    notifyNoteCatalogChanged();
  }

  return {
    ...toSavedRecording(
      toNoteSummary(meta, {
        audioUri: file.uri,
        createdAt,
        sizeBytes: file.sizeBytes,
      }),
    ),
    origin,
    mimeType: source.mimeType,
  };
}

/** Microphone takes: move the recorder temp file into the library. */
export async function persistRecording(input: {
  sourceUri: string;
  durationMillis: number;
  name?: string;
  createdAt?: number;
}): Promise<IngestedAudio> {
  return persistAudio({
    ...input,
    mode: "move",
    origin: "recording",
    fallbackExtension: DEFAULT_AUDIO_EXTENSION,
  });
}

/**
 * Import a file from Files, a share sheet, or any readable URI.
 * Copies by default so the original is left in place.
 */
export async function importAudio(input: {
  sourceUri: string;
  durationMillis?: number;
  name?: string;
  createdAt?: number;
  mode?: PersistAudioMode;
  mimeType?: string;
}): Promise<IngestedAudio> {
  return persistAudio({
    ...input,
    mode: input.mode ?? "copy",
    origin: "import",
  });
}
