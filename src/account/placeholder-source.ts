import { outcomes } from "@/placeholder/outcomes";
import { wait } from "@/placeholder/wait";

import type { Account, AccountSource } from "./types";

export const PLACEHOLDER_ACCOUNT: Account = {
  id: "sample",
  name: "Alex Morgan",
  email: "alex@example.com",
};

/** Signs in without asking anyone. Forgotten when the app quits. */
export const placeholderAccountSource: AccountSource = {
  saved: () => null,
  async signIn(_provider, signal) {
    const outcome = outcomes.get().signIn;
    await wait(outcome === "waits" ? 60 * 60 * 1000 : 1200, signal);
    if (signal.aborted) return { ok: false, reason: "cancelled" };
    return outcome === "fails"
      ? { ok: false, reason: "failed" }
      : { ok: true, account: PLACEHOLDER_ACCOUNT };
  },
  async signOut() {},
  async deleteAccount() {
    await wait(600);
    return true;
  },
  onExpired() {},
};
