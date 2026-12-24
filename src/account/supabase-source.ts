import { supabase } from "@/api/supabase";
import type { User } from "@supabase/supabase-js";
import * as AppleAuthentication from "expo-apple-authentication";
import {
  CryptoDigestAlgorithm,
  digestStringAsync,
  randomUUID,
} from "expo-crypto";
import { File, Paths } from "expo-file-system";
import * as WebBrowser from "expo-web-browser";

import type { Account, AccountSource, SavedAccount } from "./types";

const REDIRECT_URL = "basalt://auth/callback";

type Outcome = User | "cancelled";

const savedFile = () => new File(Paths.document, "account.json");

/** The photo's file name: where the app is changes with every update. */
type Stored = SavedAccount & { image?: string };

function readSaved(): SavedAccount | null {
  try {
    const file = savedFile();
    if (!file.exists) return null;
    const { account, expired, image } = JSON.parse(file.textSync()) as Stored;
    if (typeof account?.id !== "string") return null;
    const photo = image ? new File(Paths.document, image) : null;
    return {
      account: { ...account, imageUri: photo?.exists ? photo.uri : undefined },
      expired: expired === true,
    };
  } catch {
    return null;
  }
}

function save(saved: SavedAccount | null) {
  try {
    const file = savedFile();
    if (!saved) {
      const image = readSaved()?.account.imageUri;
      if (image) new File(image).delete();
      if (file.exists) file.delete();
      return;
    }
    const stored: Stored = {
      ...saved,
      image: saved.account.imageUri?.split("/").at(-1),
    };
    if (!file.exists) file.create();
    file.writeSync(JSON.stringify(stored));
  } catch (error) {
    console.error("The account could not be saved", error);
  }
}

async function signInWithApple(): Promise<Outcome> {
  const nonce = randomUUID();
  let credential: AppleAuthentication.AppleAuthenticationCredential;
  try {
    credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: await digestStringAsync(CryptoDigestAlgorithm.SHA256, nonce),
    });
  } catch (error) {
    if ((error as { code?: string }).code === "ERR_REQUEST_CANCELED") {
      return "cancelled";
    }
    throw error;
  }
  if (!credential.identityToken) throw new Error("Apple sent no token");

  const { data, error } = await supabase.auth.signInWithIdToken({
    provider: "apple",
    token: credential.identityToken,
    nonce,
  });
  if (error) throw error;

  // Apple tells the name only the very first time.
  const name = [credential.fullName?.givenName, credential.fullName?.familyName]
    .filter(Boolean)
    .join(" ");
  if (!name) return data.user;
  const updated = await supabase.auth.updateUser({ data: { full_name: name } });
  return updated.data.user ?? data.user;
}

async function signInWithGoogle(signal: AbortSignal): Promise<Outcome> {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: REDIRECT_URL, skipBrowserRedirect: true },
  });
  if (error) throw error;
  if (signal.aborted) return "cancelled";

  const close = () => WebBrowser.dismissAuthSession();
  signal.addEventListener("abort", close);
  const result = await WebBrowser.openAuthSessionAsync(data.url, REDIRECT_URL).finally(
    () => signal.removeEventListener("abort", close),
  );
  if (result.type !== "success") return "cancelled";

  const query = new URL(result.url).searchParams;
  const code = query.get("code");
  if (!code) {
    if (query.get("error") === "access_denied") return "cancelled";
    throw new Error(query.get("error_description") ?? "Google sent no code");
  }
  const session = await supabase.auth.exchangeCodeForSession(code);
  if (session.error) throw session.error;
  return session.data.user;
}

const text = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

async function accountOf(user: User): Promise<Account> {
  const { full_name, name, avatar_url } = user.user_metadata;
  const email = user.email ?? "";
  return {
    id: user.id,
    name: text(full_name) ?? text(name) ?? email,
    email,
    imageUri: await loadPhoto(user.id, text(avatar_url)),
  };
}

/** Without a photo there is an icon, so it may fail. */
async function loadPhoto(id: string, url: string | undefined) {
  if (!url) return undefined;
  try {
    const file = new File(Paths.document, `account-${id}.jpg`);
    if (file.exists) file.delete();
    return (await File.downloadFileAsync(url, file)).uri;
  } catch {
    return undefined;
  }
}

/** Signing out ourselves is not a session that expired. */
let leaving = false;

async function leave() {
  leaving = true;
  try {
    await supabase.auth.signOut({ scope: "local" });
  } catch (error) {
    console.error("Signing out failed", error);
  } finally {
    leaving = false;
    save(null);
  }
}

export const supabaseAccountSource: AccountSource = {
  saved: readSaved,

  async signIn(provider, signal) {
    try {
      const user =
        provider === "apple"
          ? await signInWithApple()
          : await signInWithGoogle(signal);
      if (user === "cancelled") return { ok: false, reason: "cancelled" };
      const account = await accountOf(user);
      if (signal.aborted) {
        await leave();
        return { ok: false, reason: "cancelled" };
      }
      save({ account, expired: false });
      return { ok: true, account };
    } catch (error) {
      console.error("Signing in failed", error);
      return { ok: false, reason: "failed" };
    }
  },

  signOut: leave,

  async deleteAccount() {
    const { error } = await supabase.rpc("delete_account");
    if (error) {
      console.error("Deleting the account failed", error);
      return false;
    }
    await leave();
    return true;
  },

  onExpired(listener) {
    supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_OUT" || leaving) return;
      const saved = readSaved();
      if (!saved) return;
      save({ ...saved, expired: true });
      listener();
    });
  },
};
