const DEFAULT_URL = "https://basalt-server.vercel.app";

export const MAX_BYTES = 2 * 1024 * 1024 * 1024;
export const UPLOAD_WINDOW_MS = 3 * 60 * 60 * 1000;
export const PROCESS_WINDOW_MS = 36 * 60 * 60 * 1000;
export const HTTP_TIMEOUT_MS = 30_000;
export const QUERY_STALL_MS = 8_000;
export const QUERY_WAIT_CAP_MS = 60_000;

export const AUDIO_MIME = new Set([
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/mp3",
  "audio/mpeg",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/aac",
  "audio/mp4a-latm",
  "audio/flac",
  "audio/x-flac",
  "audio/aiff",
  "audio/x-aiff",
  "audio/ogg",
]);

export const VIDEO_MIME = new Set([
  "video/mp4",
  "video/mpeg",
  "video/mov",
  "video/quicktime",
  "video/avi",
  "video/x-msvideo",
  "video/x-flv",
  "video/mpg",
  "video/webm",
  "video/wmv",
  "video/x-ms-wmv",
  "video/3gpp",
]);

export function isSupportedMime(mimeType: string): boolean {
  return AUDIO_MIME.has(mimeType) || VIDEO_MIME.has(mimeType);
}

export function apiUrl(): string {
  const value = readEnv("EXPO_PUBLIC_BASALT_API_URL") ?? DEFAULT_URL;
  return value.replace(/\/+$/, "");
}

export function appSecret(): string {
  return readEnv("EXPO_PUBLIC_BASALT_APP_SECRET") ?? "";
}

export function endpoint(path: string): string {
  const next = path.startsWith("/") ? path : `/${path}`;
  return `${apiUrl()}${next}`;
}

function readEnv(name: string): string | undefined {
  const value = process.env[name];
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}
