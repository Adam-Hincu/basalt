import * as SecureStore from "expo-secure-store";
import { useSyncExternalStore } from "react";

/**
 * Connection to the Basalt server.
 *
 * The access key lives in the iOS Keychain (readable after first unlock so
 * background work can use it) — it is never written to disk in plain text or
 * bundled into the app. A key supplied at build time through
 * `EXPO_PUBLIC_BASALT_API_KEY` is only a fallback for development builds.
 */

const KEY_ITEM = "basalt.accessKey";
const KEYCHAIN = { keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY };
const DEFAULT_BASE_URL = "https://basalt-server.vercel.app";
const VERIFY_TIMEOUT_MS = 15_000;

export type AccountState = {
  connected: boolean;
  /** Where the key came from: the user signed in, or the build provided one. */
  source: "keychain" | "build" | null;
  baseUrl: string;
  host: string;
};

type Listener = () => void;
const listeners = new Set<Listener>();
let cachedKey: string | null | undefined;
let state: AccountState | null = null;

// Expo inlines EXPO_PUBLIC_* only for static `process.env.NAME` reads.
const BUILD_BASE_URL = (process.env.EXPO_PUBLIC_BASALT_BASE_URL ?? "").trim();
const BUILD_API_KEY = (process.env.EXPO_PUBLIC_BASALT_API_KEY ?? "").trim();

export function baseUrl(): string {
  return (BUILD_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, "");
}

function keychainKey(): string | null {
  if (cachedKey === undefined) {
    try {
      cachedKey = SecureStore.getItem(KEY_ITEM, KEYCHAIN) || null;
    } catch {
      cachedKey = null;
    }
  }
  return cachedKey;
}

/** The key to send, or empty when signed out. */
export function apiKey(): string {
  return keychainKey() ?? BUILD_API_KEY;
}

export function getAccount(): AccountState {
  if (!state) {
    const stored = keychainKey();
    const url = baseUrl();
    state = {
      connected: Boolean(stored || BUILD_API_KEY),
      source: stored ? "keychain" : BUILD_API_KEY ? "build" : null,
      baseUrl: url,
      host: hostOf(url),
    };
  }
  return state;
}

function changed() {
  state = null;
  for (const listener of [...listeners]) listener();
}

export function subscribeAccount(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useAccount(): AccountState {
  return useSyncExternalStore(subscribeAccount, getAccount, getAccount);
}

export type VerifyResult = "ok" | "invalid" | "offline";

/**
 * Checks a key against the server without creating any work: an authorised
 * lookup of a job that cannot exist answers 404, a bad key answers 401.
 */
export async function verifyKey(key: string): Promise<VerifyResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), VERIFY_TIMEOUT_MS);
  try {
    const response = await fetch(`${baseUrl()}/api/jobs/wrun_00000000000000000000000000`, {
      headers: { Authorization: `Bearer ${key}`, Accept: "application/json" },
      signal: controller.signal,
    });
    if (response.status === 401 || response.status === 403) return "invalid";
    if (response.status === 404 || response.ok) return "ok";
    return "offline";
  } catch {
    return "offline";
  } finally {
    clearTimeout(timer);
  }
}

/** Verifies, then stores the key in the Keychain. */
export async function signIn(rawKey: string): Promise<VerifyResult> {
  const key = rawKey.trim();
  if (!/^[\x21-\x7e]{16,512}$/.test(key)) return "invalid";
  const verdict = await verifyKey(key);
  if (verdict !== "ok") return verdict;
  try {
    await SecureStore.setItemAsync(KEY_ITEM, key, KEYCHAIN);
  } catch {
    return "offline";
  }
  cachedKey = key;
  changed();
  return "ok";
}

export async function signOut(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(KEY_ITEM, KEYCHAIN);
  } catch {
    // Nothing stored.
  }
  cachedKey = null;
  changed();
}

function hostOf(url: string): string {
  const match = url.match(/^[a-z]+:\/\/([^/:?#]+)/i);
  return match ? match[1] : url;
}
