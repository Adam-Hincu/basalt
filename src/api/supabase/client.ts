import "./crypto";

import { createClient } from "@supabase/supabase-js";
import { AppState } from "react-native";

import { secureStorage } from "./secure-storage";

/** Both are public. Row level security, in `supabase/`, protects the data. */
const URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  "https://efedwutdeelddrclsyfr.supabase.co";
const PUBLISHABLE_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  "sb_publishable_5i8u-h9ZiSpwIMtJSjGFKg_LRS8CzH_";

export const supabase = createClient(URL, PUBLISHABLE_KEY, {
  auth: {
    storage: secureStorage,
    flowType: "pkce",
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Timers do not run in the background, so the session is renewed in the app.
AppState.addEventListener("change", (state) => {
  if (state === "active") void supabase.auth.startAutoRefresh();
  else void supabase.auth.stopAutoRefresh();
});

export type Access =
  | { ok: true; userId: string; token: string }
  /** `offline`: there is a session, but it could not be renewed. */
  | { ok: false; reason: "signedOut" | "offline" };

/** The session, renewed if it has to be. */
export async function getAccess(): Promise<Access> {
  try {
    const { data, error } = await supabase.auth.getSession();
    if (data.session) {
      const { access_token: token, user } = data.session;
      return { ok: true, userId: user.id, token };
    }
    return { ok: false, reason: error ? "offline" : "signedOut" };
  } catch {
    return { ok: false, reason: "offline" };
  }
}
