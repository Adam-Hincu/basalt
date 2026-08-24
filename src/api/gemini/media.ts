import { File } from "expo-file-system";

import { MediaGenerationError } from "./errors";
import type { MediaInput } from "./types";

const MIME_ALIASES: Record<string, string> = {
  "audio/m4a": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
  "audio/mp3": "audio/mpeg",
};

const EXTENSION_MIME: Record<string, string> = {
  ".m4a": "audio/mp4",
  ".aac": "audio/aac",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".flac": "audio/flac",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".heic": "image/heic",
  ".heif": "image/heif",
  ".gif": "image/gif",
};

export type ResolvedMedia = {
  uri: string;
  mimeType: string;
  sizeBytes: number;
  name: string;
};

export function resolveMedia(file: string | MediaInput): ResolvedMedia {
  const input = typeof file === "string" ? { uri: file } : file;
  const disk = new File(input.uri);
  if (!disk.exists) {
    throw new MediaGenerationError("validation", "File is missing");
  }

  const sizeBytes = input.sizeBytes ?? disk.size;
  if (!Number.isInteger(sizeBytes) || sizeBytes <= 0) {
    throw new MediaGenerationError("file_too_large", "File is empty");
  }

  const extension = `.${disk.extension.replace(/^\./, "").toLowerCase()}`;
  const rawMime = input.mimeType || disk.type || EXTENSION_MIME[extension] || "";
  const mimeType = MIME_ALIASES[rawMime.toLowerCase()] ?? rawMime.toLowerCase();
  if (!mimeType) {
    throw new MediaGenerationError(
      "unsupported_media_type",
      "Could not determine the file type",
    );
  }

  return {
    uri: disk.uri,
    mimeType,
    sizeBytes,
    name: input.name || disk.name || "basalt-media",
  };
}
