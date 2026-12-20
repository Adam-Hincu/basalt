import { Directory, File, Paths } from "expo-file-system";
import { useSyncExternalStore } from "react";

/** Languages the AI overview can be written in. `auto` follows the recording. */
export const AI_LANGUAGES = [
  "auto",
  "en",
  "ro",
  "fr",
  "de",
  "es",
  "it",
  "pt",
  "nl",
  "pl",
  "tr",
  "uk",
  "ru",
  "ar",
  "hi",
  "ja",
  "ko",
  "zh",
] as const;

export type AiLanguage = (typeof AI_LANGUAGES)[number];

export const CUSTOM_RULES_MAX = 2000;

export type Preferences = {
  aiLanguage: AiLanguage;
  customRules: string;
};

const DEFAULTS: Preferences = { aiLanguage: "auto", customRules: "" };

type Listener = () => void;
const listeners = new Set<Listener>();
let current: Preferences | null = null;

function file(): File {
  return new File(
    new Directory(Paths.document.parentDirectory, "Library", "Application Support", "basalt"),
    "preferences.json",
  );
}

function load(): Preferences {
  try {
    const target = file();
    if (!target.exists) return DEFAULTS;
    const raw = JSON.parse(target.textSync()) as Partial<Preferences>;
    return {
      aiLanguage: (AI_LANGUAGES as readonly string[]).includes(raw.aiLanguage ?? "")
        ? (raw.aiLanguage as AiLanguage)
        : DEFAULTS.aiLanguage,
      customRules:
        typeof raw.customRules === "string" ? raw.customRules.slice(0, CUSTOM_RULES_MAX) : "",
    };
  } catch {
    return DEFAULTS;
  }
}

export function getPreferences(): Preferences {
  if (!current) current = load();
  return current;
}

export function setPreferences(change: Partial<Preferences>) {
  const next: Preferences = { ...getPreferences(), ...change };
  next.customRules = next.customRules.slice(0, CUSTOM_RULES_MAX);
  current = next;
  try {
    const target = file();
    if (!target.parentDirectory.exists) {
      target.parentDirectory.create({ intermediates: true, idempotent: true });
    }
    if (!target.exists) target.create();
    target.write(JSON.stringify(next));
  } catch {
    // Keeps working for this session if the write fails.
  }
  for (const listener of [...listeners]) listener();
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function usePreferences(): Preferences {
  return useSyncExternalStore(subscribe, getPreferences, getPreferences);
}

/** What the server receives with a new job. Older servers ignore it. */
export function jobOptions(): { language?: string; instructions?: string } {
  const prefs = getPreferences();
  const instructions = prefs.customRules.trim();
  return {
    ...(prefs.aiLanguage !== "auto" ? { language: prefs.aiLanguage } : {}),
    ...(instructions ? { instructions } : {}),
  };
}
