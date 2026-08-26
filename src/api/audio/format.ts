import { createAudioPlayer } from "expo-audio";

import { getFile, normalizeExtension, type StoredFile } from "../files";

/** Default container for microphone recordings (AAC-LC in MPEG-4). */
export const DEFAULT_AUDIO_EXTENSION = ".m4a";

/**
 * Formats Basalt will copy into the library, play, and send for generation.
 *
 * Gemini native audio inputs:
 * https://ai.google.dev/gemini-api/docs/audio (WAV, MP3, AIFF, AAC, OGG, FLAC)
 * plus Google Cloud / Firebase audio MIME types (M4A, MPEG, MPGA, Opus, WebM).
 * `.m4a` is always included — that is also the microphone recording container.
 */
export const SUPPORTED_AUDIO_EXTENSIONS = [
  DEFAULT_AUDIO_EXTENSION,
  ".aac",
  ".aif",
  ".aiff",
  ".flac",
  ".mp3",
  ".mpeg",
  ".mpga",
  ".oga",
  ".ogg",
  ".opus",
  ".wav",
  ".weba",
  ".webm",
] as const;

export type SupportedAudioExtension =
  (typeof SUPPORTED_AUDIO_EXTENSIONS)[number];

const AUDIO_MIME_BY_EXTENSION: Record<SupportedAudioExtension, string> = {
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".aif": "audio/aiff",
  ".aiff": "audio/aiff",
  ".flac": "audio/flac",
  ".mp3": "audio/mpeg",
  ".mpeg": "audio/mpeg",
  ".mpga": "audio/mpga",
  ".oga": "audio/ogg",
  ".ogg": "audio/ogg",
  ".opus": "audio/opus",
  ".wav": "audio/wav",
  ".weba": "audio/webm",
  ".webm": "audio/webm",
};

const AUDIO_MIME_ALIASES: Record<string, string> = {
  "audio/m4a": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
  "audio/mp4": "audio/mp4",
  "audio/aac": "audio/aac",
  "audio/x-aac": "audio/aac",
  "audio/mp3": "audio/mpeg",
  "audio/mpeg": "audio/mpeg",
  "audio/mpga": "audio/mpga",
  "audio/wav": "audio/wav",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/aiff": "audio/aiff",
  "audio/x-aiff": "audio/aiff",
  "audio/flac": "audio/flac",
  "audio/x-flac": "audio/flac",
  "audio/ogg": "audio/ogg",
  "audio/vorbis": "audio/ogg",
  "audio/opus": "audio/opus",
  "audio/webm": "audio/webm",
};

/** MIME types passed to the Files picker so only supported audio is offered. */
export const SUPPORTED_AUDIO_PICKER_TYPES: readonly string[] = [
  ...new Set([
    ...Object.values(AUDIO_MIME_BY_EXTENSION),
    ...Object.keys(AUDIO_MIME_ALIASES),
  ]),
];

const SUPPORTED_AUDIO_EXTENSION_SET = new Set<string>(SUPPORTED_AUDIO_EXTENSIONS);
const SUPPORTED_AUDIO_MIME_SET = new Set(Object.values(AUDIO_MIME_BY_EXTENSION));

const DURATION_PROBE_TIMEOUT_MS = 8000;

/** i18n keys for ingest failures; add entries here when introducing new failure reasons. */
export const audioFileFailureMessageKey = {
  missing: "audio.ingestMissing",
  unsupported: "audio.ingestUnsupported",
  empty: "audio.ingestEmpty",
  storage: "audio.ingestStorage",
} as const;

export type AudioFileFailure = keyof typeof audioFileFailureMessageKey;

export class AudioFileError extends Error {
  readonly code: AudioFileFailure;

  constructor(code: AudioFileFailure, message: string) {
    super(message);
    this.name = "AudioFileError";
    this.code = code;
  }
}

export type InspectedAudio = {
  uri: string;
  /** Filename including extension. */
  name: string;
  /** Display label with the extension stripped. */
  displayName: string;
  extension: SupportedAudioExtension;
  mimeType: string;
  sizeBytes: number;
  createdAt: number | null;
};

export function isSupportedAudioExtension(
  extension: string,
): extension is SupportedAudioExtension {
  return SUPPORTED_AUDIO_EXTENSION_SET.has(normalizeExtension(extension));
}

export function isSupportedAudioFileName(name: string): boolean {
  const fileName = fileNameFromPath(name);
  if (!fileName) {
    return false;
  }

  const extension = extensionFromFileName(fileName);
  return extension != null && isSupportedAudioExtension(extension);
}

export function isSupportedAudioMime(mime: string): boolean {
  return normalizeAudioMime(mime) != null;
}

/** Canonical audio MIME for an extension, or `null` when it is not audio. */
export function audioMimeType(extension: string): string | null {
  const normalized = normalizeExtension(extension);
  if (!isSupportedAudioExtension(normalized)) {
    return null;
  }

  return AUDIO_MIME_BY_EXTENSION[normalized];
}

/** Maps aliases (`audio/mp3`) to a canonical type, or `null` when not audio. */
export function normalizeAudioMime(mime: string): string | null {
  const lower = mime.trim().toLowerCase();
  if (!lower) {
    return null;
  }

  const aliased = AUDIO_MIME_ALIASES[lower];
  if (aliased) {
    return aliased;
  }

  return SUPPORTED_AUDIO_MIME_SET.has(lower) ? lower : null;
}

export function extensionForAudioMime(mime: string): SupportedAudioExtension | null {
  const canonical = normalizeAudioMime(mime);
  if (!canonical) {
    return null;
  }

  for (const extension of SUPPORTED_AUDIO_EXTENSIONS) {
    if (AUDIO_MIME_BY_EXTENSION[extension] === canonical) {
      return extension;
    }
  }

  return null;
}

/** Last path segment of a URI or filename. */
export function fileNameFromPath(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }

  const withoutQuery = trimmed.split(/[?#]/, 1)[0] ?? trimmed;
  const segments = withoutQuery.split(/[/\\]/);
  const last = segments[segments.length - 1] ?? "";
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}

export function extensionFromFileName(name: string): string {
  const fileName = fileNameFromPath(name);
  const dot = fileName.lastIndexOf(".");
  if (dot <= 0 || dot === fileName.length - 1) {
    return "";
  }

  return normalizeExtension(fileName.slice(dot));
}

/** Filename without its extension, suitable as a note display name. */
export function displayNameFromFileName(name: string): string {
  const fileName = fileNameFromPath(name);
  if (!fileName) {
    return "";
  }

  const extension = extensionFromFileName(fileName);
  if (!extension) {
    return fileName.trim();
  }

  return fileName.slice(0, -extension.length).trim();
}

function resolveAudioExtension(
  file: StoredFile,
  options?: { fallbackExtension?: SupportedAudioExtension; mimeType?: string },
): SupportedAudioExtension | null {
  const fromName = extensionFromFileName(file.name) || normalizeExtension(file.extension);
  if (isSupportedAudioExtension(fromName)) {
    return fromName;
  }

  return (
    extensionForAudioMime(file.mimeType) ??
    (options?.mimeType ? extensionForAudioMime(options.mimeType) : null) ??
    options?.fallbackExtension ??
    null
  );
}

/** Reads type, size, and display name from a local audio URI. */
export function inspectAudioSource(
  uri: string,
  options?: {
    fallbackExtension?: SupportedAudioExtension;
    /** Hint when the on-disk name has no recognizable extension. */
    mimeType?: string;
  },
): InspectedAudio {
  if (!uri.trim()) {
    throw new AudioFileError("missing", "Audio source is missing");
  }

  const file = getFile(uri);
  if (!file) {
    throw new AudioFileError("missing", "Audio source is missing");
  }

  if (!Number.isFinite(file.sizeBytes) || file.sizeBytes <= 0) {
    throw new AudioFileError("empty", "Audio file is empty");
  }

  const extension = resolveAudioExtension(file, options);
  if (!extension) {
    throw new AudioFileError("unsupported", "Audio format is not supported");
  }

  const name = file.name?.includes(".") ? file.name : `audio${extension}`;
  const displayName = displayNameFromFileName(name);

  return {
    uri: file.uri,
    name,
    displayName,
    extension,
    mimeType: audioMimeType(extension) ?? file.mimeType,
    sizeBytes: file.sizeBytes,
    createdAt: file.createdAt,
  };
}

/**
 * Filename stored in `{id}.json` `audio`. `null` means no linked take.
 * A missing or invalid value falls back to `{id}.m4a` for legacy sidecars.
 */
export function audioFileNameFromMeta(
  parsed: unknown,
  id: string,
  fallbackFileName: string,
): string | null {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return fallbackFileName;
  }

  const audio = (parsed as Record<string, unknown>).audio;
  if (audio === null) {
    return null;
  }

  if (typeof audio === "string" && audio.trim()) {
    const name = fileNameFromPath(audio);
    const extension = extensionFromFileName(name);
    if (isSupportedAudioExtension(extension)) {
      return `${id}${extension}`;
    }
  }

  return fallbackFileName;
}

export function canImportAudio(uri: string): boolean {
  try {
    inspectAudioSource(uri);
    return true;
  } catch {
    return false;
  }
}

/** Loads just enough of a file to read duration. Returns 0 when unknown. */
export async function probeAudioDurationMillis(uri: string): Promise<number> {
  if (!uri.trim()) {
    return 0;
  }

  const player = createAudioPlayer({ uri }, { updateInterval: 100 });
  try {
    if (player.isLoaded && Number.isFinite(player.duration) && player.duration > 0) {
      return Math.round(player.duration * 1000);
    }

    return await new Promise<number>((resolve) => {
      let settled = false;
      const finish = (seconds: number) => {
        if (settled) {
          return;
        }
        settled = true;
        subscription.remove();
        clearTimeout(timeout);
        resolve(
          Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 1000) : 0,
        );
      };

      const timeout = setTimeout(() => {
        finish(player.duration);
      }, DURATION_PROBE_TIMEOUT_MS);

      const subscription = player.addListener(
        "playbackStatusUpdate",
        (status) => {
          if (status.error) {
            finish(0);
            return;
          }

          if (status.isLoaded && status.duration > 0) {
            finish(status.duration);
          }
        },
      );
    });
  } catch (error) {
    console.warn("[audio] Failed to probe duration", uri, error);
    return 0;
  } finally {
    player.remove();
  }
}
