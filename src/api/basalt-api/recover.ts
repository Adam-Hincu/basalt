import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { AppState, type AppStateStatus } from "react-native";

import { BACKGROUND_TASK_NAME, readConfig } from "./config";
import { onJobChange } from "./notify";
import { loadPersisted } from "./persist";
import { resumePersisted } from "./process";
import { isTerminalStatus } from "./types";

let started = false;
let appState: AppStateStatus = AppState.currentState;
let syncing = false;

if (!TaskManager.isTaskDefined(BACKGROUND_TASK_NAME)) {
  TaskManager.defineTask(BACKGROUND_TASK_NAME, async () => {
    try {
      const result = await resumePersisted();
      if (result && !result.ok && result.error.retryable) {
        return BackgroundTask.BackgroundTaskResult.Failed;
      }
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export function startRecovery() {
  if (started) {
    return;
  }
  started = true;

  AppState.addEventListener("change", onAppState);
  onJobChange(() => {
    void syncBackgroundTask();
  });

  void recover();
  void syncBackgroundTask();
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
    void syncBackgroundTask();
  }
}

function onAppState(next: AppStateStatus) {
  const resumed = appState !== "active" && next === "active";
  appState = next;
  if (resumed) {
    void recover();
  }
}

async function syncBackgroundTask() {
  try {
    const config = readConfig();
    if (!config.ok) {
      return;
    }

    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) {
      return;
    }

    const stored = loadPersisted();
    const active = stored.ok && stored.data != null && !isTerminalStatus(stored.data.status);
    const registered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_TASK_NAME);

    if (active && !registered) {
      await BackgroundTask.registerTaskAsync(BACKGROUND_TASK_NAME, {
        minimumInterval: 15,
      });
      return;
    }
    if (!active && registered) {
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_TASK_NAME);
    }
  } catch {
    // Deferred wake is best-effort; foreground resume still recovers.
  }
}
