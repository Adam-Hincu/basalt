export type Account = {
  id: string;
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

export type SavedAccount = {
  account: Account;
  /** Signed out by the server, not by the person. */
  expired: boolean;
};

/** Where accounts come from: Supabase, or the samples. */
export type AccountSource = {
  /** Who was signed in when the app was last open. */
  saved: () => SavedAccount | null;
  signIn: (provider: SignInProvider, signal: AbortSignal) => Promise<SignInResult>;
  /** Forgets the session on this iPhone. Works without a connection. */
  signOut: () => Promise<void>;
  /** Deletes the account and its notes for good. False if it did not work. */
  deleteAccount: () => Promise<boolean>;
  /** The server turned the session down. */
  onExpired: (listener: () => void) => void;
};
