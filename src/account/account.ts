import { usesSampleData } from "@/placeholder/sample-data";
import { wait } from "@/placeholder/wait";
import { createStore, useStore } from "@/store";

import { placeholderAccountSource } from "./placeholder-source";
import { supabaseAccountSource } from "./supabase-source";
import type { Account, AccountSource, SignInProvider } from "./types";

const source: AccountSource = usesSampleData
  ? placeholderAccountSource
  : supabaseAccountSource;

export type AccountState =
  /** `deleted`: the account that was here is gone, and its data with it. */
  | { status: "signedOut"; deleted?: string }
  /** Signed out by the server, not by the person. Their notes stay here. */
  | { status: "expired"; account?: Account }
  | { status: "signedIn"; account: Account };

function initialAccount(): AccountState {
  const saved = source.saved();
  if (!saved) return { status: "signedOut" };
  return {
    status: saved.expired ? "expired" : "signedIn",
    account: saved.account,
  };
}

export const accountStore = createStore<AccountState>(initialAccount());

source.onExpired(expireSession);

export const useAccount = () => useStore(accountStore, (state) => state);

export const isSignedIn = () => accountStore.get().status === "signedIn";

/** Whose notes are on this iPhone right now. Null while signed out. */
export function currentOwner(): string | null {
  const state = accountStore.get();
  return state.status === "signedOut" ? null : (state.account?.id ?? null);
}

export async function signIn(provider: SignInProvider, signal: AbortSignal) {
  const result = await source.signIn(provider, signal);
  if (signal.aborted) return "cancelled";
  if (!result.ok) return result.reason;
  accountStore.set({ status: "signedIn", account: result.account });
  return "signedIn";
}

type Leaving = () => Promise<void> | void;

const leaving = new Set<Leaving>();

/** For what still needs the session, right before it is given up. */
export const onLeaving = (listener: Leaving) => void leaving.add(listener);

/** Without a connection it does not wait for long. */
const LEAVE_MS = 3000;

async function finishUp() {
  const work = Promise.all([...leaving].map((listener) => listener()));
  await Promise.race([
    work.catch((error: unknown) => console.error("Finishing up failed", error)),
    wait(LEAVE_MS),
  ]);
}

export async function signOut() {
  await finishUp();
  await source.signOut();
  accountStore.set({ status: "signedOut" });
}

/** False if it did not work, and the account is still there. */
export async function deleteAccount() {
  const deleted = currentOwner() ?? undefined;
  await finishUp();
  if (!(await source.deleteAccount())) return false;
  accountStore.set({ status: "signedOut", deleted });
  return true;
}

/** For when the server turns the session down. */
export function expireSession() {
  const state = accountStore.get();
  accountStore.set({
    status: "expired",
    account: state.status === "signedOut" ? undefined : state.account,
  });
}
