import { accountStore, currentOwner, isSignedIn, onLeaving } from "@/account";
import { setTokenSource } from "@/api/basalt-api";
import { getAccess } from "@/api/supabase";
import {
  resumeGeneration,
  stopAllGenerations,
  stopGenerationsWithout,
} from "@/generation";
import { libraryStore, loadLibrary, showLibrary } from "@/library";
import { accountLibrarySource, push, switchLibrary } from "@/library/account-source";
import { forgetOldNotes } from "@/note-content";
import { forgetConversations } from "@/pages/chat/conversation";
import { usesSampleData } from "@/placeholder/sample-data";
import { switchPreferences, syncPreferences } from "@/preferences";
import { AppState } from "react-native";

let started = false;

/** Keeps everything on this iPhone in step with who is signed in. */
export function startSession() {
  if (started || usesSampleData) return;
  started = true;

  setTokenSource(async () => {
    const access = await getAccess();
    if (access.ok) return { ok: true, data: access.token };
    return {
      ok: false,
      error:
        access.reason === "offline"
          ? { code: "NETWORK", message: "The session could not be renewed", retryable: true }
          : { code: "UNAUTHORIZED", message: "Nobody is signed in", retryable: false },
    };
  });

  onLeaving(() => {
    stopAllGenerations();
    return push();
  });

  let owner = currentOwner();
  accountStore.subscribe(() => {
    const state = accountStore.get();
    const next = currentOwner();
    if (next !== owner) {
      const deleted = state.status === "signedOut" ? state.deleted : undefined;
      if (owner) {
        stopAllGenerations();
        forgetConversations();
      }
      owner = next;
      switchLibrary(next, deleted);
      switchPreferences(next, deleted);
      showLibrary(accountLibrarySource.saved());
    }
    if (state.status === "signedIn") refresh();
  });

  libraryStore.subscribe(() => {
    const { items } = libraryStore.get();
    forgetOldNotes(items);
    stopGenerationsWithout(items);
  });

  AppState.addEventListener("change", (next) => {
    if (next === "active") refresh();
  });

  resumeGeneration(isSignedIn());
  void syncPreferences();
}

function refresh() {
  void loadLibrary();
  void syncPreferences();
  resumeGeneration(isSignedIn());
}
