import { addUserInteractionListener } from "expo-widgets";
import { AppState, type AppStateStatus } from "react-native";

import { startActivityRuntime } from "./activity";
import { resumePersisted } from "./process";
import { stop } from "./stop";
import { STOP_TARGET } from "./targets";

let started = false;
let appState = (AppState.currentState ?? "active") as AppStateStatus;
let syncing = false;

export function startRecovery() {
  if (started) {
    return;
  }
  started = true;

  startActivityRuntime();
  addUserInteractionListener((event) => {
    if (event.target === STOP_TARGET) {
      void stop();
    }
  });
  AppState.addEventListener("change", onAppState);
  void recover();
}

async function recover() {
  if (syncing) {
    return;
  }
  syncing = true;
  try {
    await resumePersisted();
  } finally {
    syncing = false;
  }
}

function onAppState(next: AppStateStatus) {
  const resumed = appState !== "active" && next === "active";
  appState = next;
  if (resumed) {
    void recover();
  }
}
