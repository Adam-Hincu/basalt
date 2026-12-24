import { currentOwner } from "@/account";
import { getAccess, supabase } from "@/api/supabase";
import { libraryFile } from "@/library/files";
import { usesSampleData } from "@/placeholder/sample-data";
import { createStore, useStore } from "@/store";

import type { Preferences } from "./types";

export type { Preferences } from "./types";

/** As long as the server takes. */
export const CUSTOM_RULES_MAX = 2000;

/** `sent`: the account has them. */
type Stored = Preferences & { sent: boolean };

const nothing: Stored = { language: null, customRules: "", sent: true };

let owner = currentOwner();
const fileName = () => `preferences-${owner ?? "local"}`;

function read(): Stored {
  const stored = usesSampleData
    ? null
    : (libraryFile.read(fileName()) as Partial<Stored> | null);
  return { ...nothing, ...stored };
}

const store = createStore<Stored>(read());

function keep(next: Stored) {
  store.set(next);
  if (!usesSampleData) libraryFile.write(fileName(), next);
}

export const getPreferences = (): Preferences => store.get();

export const usePreference = <Key extends keyof Preferences>(key: Key) =>
  useStore(store, (state) => state[key] as Preferences[Key]);

export function setPreferences(change: Partial<Preferences>) {
  keep({ ...store.get(), ...change, sent: false });
  void syncPreferences();
}

/** Sends what changed here, or else gets what changed elsewhere. */
export async function syncPreferences() {
  if (usesSampleData || !owner) return;
  const access = await getAccess();
  if (!access.ok || access.userId !== owner) return;

  const before = store.get();
  try {
    if (!before.sent) {
      const { error } = await supabase.from("preferences").upsert({
        user_id: access.userId,
        language: before.language,
        custom_rules: before.customRules,
      });
      if (error) throw error;
      if (store.get() === before) keep({ ...before, sent: true });
      return;
    }
    const { data, error } = await supabase
      .from("preferences")
      .select("language, custom_rules")
      .maybeSingle<{ language: string | null; custom_rules: string }>();
    if (error) throw error;
    if (data && store.get() === before) {
      keep({ language: data.language, customRules: data.custom_rules, sent: true });
    }
  } catch (error) {
    console.error("The preferences could not be synced", error);
  }
}

/** Someone signed in or out. */
export function switchPreferences(next: string | null, deleted?: string) {
  if (next === owner) return;
  owner = next;
  store.set(read());
  if (deleted) libraryFile.remove(`preferences-${deleted}`);
}
