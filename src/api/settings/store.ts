import { useSyncExternalStore } from "react";
import { Settings as UserDefaults } from "react-native";

import {
    isLocaleTag,
    isThemePreference,
    localeLanguageNames,
    settingDefaults,
    settingKeys,
    type AppSettings,
    type LocaleLanguageName,
    type LocaleTag,
    type SettingKey,
} from "./schema";
import { applyTheme } from "./theme";

type Listener = () => void;

const listeners = new Set<Listener>();
let snapshot: AppSettings | null = null;

function parseLocale(stored: unknown, fallback: LocaleTag): LocaleTag {
  return isLocaleTag(stored) ? stored : fallback;
}

const parse: { [K in SettingKey]: (stored: unknown) => AppSettings[K] } = {
  appLanguage: (stored) => parseLocale(stored, settingDefaults.appLanguage),
  aiLanguage: (stored) => parseLocale(stored, settingDefaults.aiLanguage),
  theme: (stored) =>
    isThemePreference(stored) ? stored : settingDefaults.theme,
};

function read<K extends SettingKey>(key: K): AppSettings[K] {
  return parse[key](UserDefaults.get(settingKeys[key]));
}

function computeSnapshot(): AppSettings {
  return {
    appLanguage: read("appLanguage"),
    aiLanguage: read("aiLanguage"),
    theme: read("theme"),
  };
}

function notify(): void {
  for (const listener of listeners) {
    try {
      listener();
    } catch (error) {
      console.warn("[settings] Listener failed", error);
    }
  }
}

function invalidate(): void {
  snapshot = null;
  applyTheme(read("theme"));
  notify();
}

/** Current settings. Unset keys resolve from `settingDefaults` (Apple registration domain). */
export function getSettings(): AppSettings {
  if (snapshot == null) {
    snapshot = computeSnapshot();
  }
  return snapshot;
}

export function getSetting<K extends SettingKey>(key: K): AppSettings[K] {
  return getSettings()[key];
}

/** Live AI Language setting as an English name for the generate API. */
export function getAiLanguageName(): LocaleLanguageName {
  return localeLanguageNames[getSetting("aiLanguage")];
}

/**
 * Persist a setting in NSUserDefaults. Writes immediately to the in-memory
 * cache; the system flushes to disk asynchronously.
 */
export function setSetting<K extends SettingKey>(
  key: K,
  value: AppSettings[K],
): void {
  const defaultsKey = settingKeys[key];
  if (UserDefaults.get(defaultsKey) === value) {
    return;
  }

  UserDefaults.set({ [defaultsKey]: value });
  invalidate();
}

export function subscribeSettings(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Subscribe to UserDefaults changes from outside JS (system Settings, other
 * processes). In-app `set()` is ignored by `watchKeys` — we notify those ourselves.
 */
export function bootstrapSettings(): () => void {
  applyTheme(read("theme"));

  const watchId = UserDefaults.watchKeys(
    Object.values(settingKeys),
    invalidate,
  );

  return () => {
    UserDefaults.clearWatch(watchId);
  };
}

export function useSettings(): AppSettings {
  return useSyncExternalStore(subscribeSettings, getSettings, getSettings);
}

export function useSetting<K extends SettingKey>(key: K): AppSettings[K] {
  return useSyncExternalStore(
    subscribeSettings,
    () => getSetting(key),
    () => getSetting(key),
  );
}
