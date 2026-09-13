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
export const BACKGROUND_TASK_NAME = "basalt-api.job";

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

export function preferredMimeType(mimeType: string, fileName?: string): string {
  const mime = mimeType.trim().toLowerCase();
  const name = fileName?.trim().toLowerCase() ?? "";
  if (mime === "audio/m4a" || mime === "audio/x-m4a" || name.endsWith(".m4a")) {
    return "audio/mp4";
  }
  return mimeType.trim();
}

export function authHeaders(apiKey: string): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    "x-api-key": apiKey,
    Accept: "application/json",
  };
}

function env(name: string): string {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

function normalizeBaseUrl(value: string): string {
  return value.replace(/\/+$/, "");
}
