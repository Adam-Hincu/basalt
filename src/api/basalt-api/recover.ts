import { AppState, type AppStateStatus } from "react-native";

import { beginActivityForResume } from "./activity";
import { resumePersisted } from "./process";

let started = false;
let appState: AppStateStatus = AppState.currentState;
let syncing = false;

export function startRecovery() {
  if (started) {
    return;
  }
  started = true;

  AppState.addEventListener("change", onAppState);
  void recover(false);
}

async function recover(fromForeground: boolean) {
  if (syncing) {
    return;
  }
  syncing = true;
  try {
    if (fromForeground && AppState.currentState === "active") {
      await beginActivityForResume();
    }
    await resumePersisted();
  } finally {
    syncing = false;
  }
}

function onAppState(next: AppStateStatus) {
  const resumed = appState !== "active" && next === "active";
  appState = next;
  if (resumed) {
    void recover(true);
  }
}
