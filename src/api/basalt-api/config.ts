import { error, fail, ok } from "./error";
import type { BasaltResult } from "./types";

export const MAX_BYTES = 2 * 1024 * 1024 * 1024;
export const CHUNK_BYTES = 8 * 1024 * 1024;
export const API_TIMEOUT_MS = 30_000;
export const RETRY_LIMIT = 5;
export const POLL_MIN_MS = 700;
export const POLL_MAX_MS = 8_000;
export const NATIVE_UPLOAD_WAIT_MS = 2_000;
export const NATIVE_UPLOAD_WAIT_TRIES = 6;

const MIME_ALIASES: Record<string, string> = {
  "audio/m4a": "audio/mp4",
  "audio/x-m4a": "audio/mp4",
  "audio/mp3": "audio/mpeg",
  "audio/x-wav": "audio/wav",
  "audio/wave": "audio/wav",
  "audio/x-aac": "audio/aac",
};

const ALLOWED_MIME_TYPES = new Set([
  "audio/mp4",
  "audio/mpeg",
  "audio/wav",
  "audio/aac",
  "audio/flac",
  "audio/ogg",
  "audio/aiff",
  "audio/webm",
]);

const EXTENSION_TO_MIME: Record<string, string> = {
  m4a: "audio/mp4",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  aac: "audio/aac",
  flac: "audio/flac",
  ogg: "audio/ogg",
  aiff: "audio/aiff",
  aif: "audio/aiff",
  mp4: "video/mp4",
  m4v: "video/mp4",
  mov: "video/quicktime",
  mpeg: "video/mpeg",
  mpg: "video/mpeg",
  webm: "video/webm",
  flv: "video/x-flv",
  avi: "video/x-msvideo",
  wmv: "video/x-ms-wmv",
  "3gp": "video/3gpp",
};

export type BasaltConfig = {
  baseUrl: string;
  apiKey: string;
};

export function readConfig(): BasaltResult<BasaltConfig> {
  const baseUrl = normalizeBaseUrl(env("EXPO_PUBLIC_BASALT_BASE_URL"));
  const apiKey = env("EXPO_PUBLIC_BASALT_API_KEY");

  if (!baseUrl) {
    return fail(error("CONFIG", "EXPO_PUBLIC_BASALT_BASE_URL is not set"));
  }
  if (!apiKey) {
    return fail(error("CONFIG", "EXPO_PUBLIC_BASALT_API_KEY is not set"));
  }

  return ok({ baseUrl, apiKey });
}

export function normalizeMimeType(mimeType: string): string {
  const mime = mimeType.trim().toLowerCase();
  return MIME_ALIASES[mime] ?? mime;
}

export function isAllowedMimeType(mimeType: string): boolean {
  const normalized = normalizeMimeType(mimeType);
  return normalized.startsWith("audio/") && ALLOWED_MIME_TYPES.has(normalized);
}

export function preferredMimeType(mimeType: string, fileName?: string): string {
  const normalized = normalizeMimeType(mimeType);
  const fromName = mimeFromFileName(fileName);
  if (fromName === "audio/mp4") {
    return "audio/mp4";
  }
  if (isAllowedMimeType(normalized)) {
    return normalized;
  }
  if (isGenericMime(normalized) && fromName) {
    return fromName;
  }
  return normalized;
}

export function authHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "x-api-key": apiKey,
    Accept: "application/json",
  };
}

function mimeFromFileName(fileName?: string): string | null {
  const extension = fileName?.trim().toLowerCase().split(".").pop();
  if (!extension || !fileName?.includes(".")) {
    return null;
  }
  return EXTENSION_TO_MIME[extension] ?? null;
}

function isGenericMime(mimeType: string): boolean {
  return (
    mimeType.length === 0 ||
    mimeType === "application/octet-stream" ||
    mimeType === "application/binary" ||
    mimeType === "binary/octet-stream"
  );
}

function env(name: string): string {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, "");
}
