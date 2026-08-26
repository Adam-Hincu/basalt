import { File } from "expo-file-system";

import {
  audioMimeType,
  normalizeAudioMime,
} from "@/api/audio/format";
import { MediaGenerationError } from "./errors";
import type { MediaInput } from "./types";

const EXTENSION_MIME: Record<string, string> = {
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
  const rawMime =
    input.mimeType ||
    disk.type ||
    audioMimeType(extension) ||
    EXTENSION_MIME[extension] ||
    "";
  const mimeType =
    normalizeAudioMime(rawMime) ?? rawMime.toLowerCase();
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
