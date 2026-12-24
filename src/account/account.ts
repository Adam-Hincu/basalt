import { createStore, useStore } from "@/store";

import { placeholderAccountSource } from "./placeholder-source";
import type { Account, AccountSource, SignInProvider } from "./types";

/** Swap this for the Supabase one to wire accounts up. */
const source: AccountSource = placeholderAccountSource;

export type AccountState =
  | { status: "signedOut" }
  /** Signed out by the server, not by the person. */
  | { status: "expired" }
  | { status: "signedIn"; account: Account };

export const accountStore = createStore<AccountState>({ status: "signedOut" });

export const useAccount = () => useStore(accountStore, (state) => state);

export const isSignedIn = () => accountStore.get().status === "signedIn";

export async function signIn(provider: SignInProvider, signal: AbortSignal) {
  const result = await source.signIn(provider, signal);
  if (signal.aborted) return "cancelled";
  if (!result.ok) return result.reason;
  accountStore.set({ status: "signedIn", account: result.account });
  return "signedIn";
}

export async function signOut() {
  await source.signOut();
  accountStore.set({ status: "signedOut" });
}

/** False if it did not work, and the account is still there. */
export async function deleteAccount() {
  const deleted = await source.deleteAccount();
  if (deleted) accountStore.set({ status: "signedOut" });
  return deleted;
}

/** For when the server turns the session down. */
export function expireSession() {
  accountStore.set({ status: "expired" });
}
