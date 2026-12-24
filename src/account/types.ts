export type Account = {
  name: string;
  email: string;
  /** Local file URI of the profile photo. */
  imageUri?: string;
};

export type SignInProvider = "google" | "apple";

export type SignInResult =
  | { ok: true; account: Account }
  /** `cancelled`: the person closed Google's or Apple's own screen. */
  | { ok: false; reason: "cancelled" | "failed" };

/**
 * Where accounts come from. `account.ts` names the one in use: Supabase goes
 * there, behind these same functions, and nothing in the UI changes.
 */
export type AccountSource = {
  signIn: (provider: SignInProvider, signal: AbortSignal) => Promise<SignInResult>;
  /** Forgets the session on this iPhone. Works without a connection. */
  signOut: () => Promise<void>;
  /** Deletes the account and its notes for good. False if it did not work. */
  deleteAccount: () => Promise<boolean>;
};
