import * as BackgroundFetch from "expo-background-fetch";
import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";
import { AppState, type AppStateStatus } from "react-native";

import { resumeAll } from "./engine";

export const PROCESS_TASK = "basalt.jobs.process";
export const FETCH_TASK = "basalt.jobs.fetch";

let registered = false;
let listening = false;

TaskManager.defineTask(PROCESS_TASK, async () => {
  try {
    await resumeAll();
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

TaskManager.defineTask(FETCH_TASK, async () => {
  try {
    await resumeAll();
    return BackgroundFetch.BackgroundFetchResult.NewData;
  } catch {
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export async function registerBackgroundWork(): Promise<void> {
  if (registered) {
    return;
  }
  registered = true;
  listenForForeground();

  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status === BackgroundTask.BackgroundTaskStatus.Available) {
      const already = await TaskManager.isTaskRegisteredAsync(PROCESS_TASK);
      if (!already) {
        await BackgroundTask.registerTaskAsync(PROCESS_TASK, {
          minimumInterval: 15,
        });
      }
    }
  } catch {
    registered = false;
  }

  try {
    const already = await TaskManager.isTaskRegisteredAsync(FETCH_TASK);
    if (!already) {
      await BackgroundFetch.registerTaskAsync(FETCH_TASK, {
        minimumInterval: 60,
        stopOnTerminate: false,
        startOnBoot: true,
      });
    }
  } catch {
    // Fetch is best-effort; processing + launch resume still cover the job.
  }
}

function listenForForeground(): void {
  if (listening) {
    return;
  }
  listening = true;
  AppState.addEventListener("change", (state: AppStateStatus) => {
    if (state === "active") {
      void resumeAll();
    }
  });
}
