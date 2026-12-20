import * as BackgroundTask from "expo-background-task";
import * as TaskManager from "expo-task-manager";

import { getJob } from "@/api/basalt-api/jobs";
import { jobChanged } from "@/api/basalt-api/notify";
import { loadPersisted, mergeJob, savePersisted } from "@/api/basalt-api/persist";
import { isTerminalStatus } from "@/api/basalt-api/types";

const TASK = "basalt.job-refresh";

/**
 * While a job runs on the server and the app sleeps, iOS wakes us now and
 * then. One status check is enough: when the job has finished, the change
 * flows through `reconcile()`, which files the notes and ends the Live
 * Activity with its outcome.
 */
TaskManager.defineTask(TASK, async () => {
  try {
    const stored = loadPersisted();
    const job = stored.ok ? stored.data : null;
    if (!job || isTerminalStatus(job.status)) {
      return BackgroundTask.BackgroundTaskResult.Success;
    }
    const latest = await getJob(job.jobId);
    if (latest.ok) {
      savePersisted(mergeJob(job, latest.data));
      jobChanged();
    }
    return BackgroundTask.BackgroundTaskResult.Success;
  } catch {
    return BackgroundTask.BackgroundTaskResult.Failed;
  }
});

let registered = false;

/** Asks iOS for periodic background time. Safe to call repeatedly. */
export async function registerBackgroundRefresh() {
  if (registered) return;
  registered = true;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) {
      await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 15 });
    }
  } catch {
    registered = false;
  }
}
