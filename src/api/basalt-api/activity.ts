import {
  ContinuedProcessing,
  type ContinuedProcessingTask,
} from "continued-processing";
import { AppState } from "react-native";

import i18n from "@/i18n";

import { abortJob, isAborted } from "./abort";
import { cancelJob } from "./jobs";
import { onJobChange } from "./notify";
import { loadPersisted } from "./persist";
import type { PersistedJob } from "./types";
import { isServerOwnedStatus, isTerminalStatus } from "./types";

const TOTAL = 100;

let task: ContinuedProcessingTask | null = null;
let bound = false;
let generateTicks = 0;
let lastUploadSync = 0;

export function bindActivity() {
  if (bound) {
    return;
  }
  bound = true;

  ContinuedProcessing.addCancelListener((event) => {
    if (event.id !== task?.id) {
      return;
    }
    task = null;
    abortJob();
    const stored = loadPersisted();
    if (stored.ok && stored.data && !isTerminalStatus(stored.data.status)) {
      void cancelJob(stored.data.jobId, "system-cancelled");
    }
  });

  onJobChange(() => {
    const stored = loadPersisted();
    if (!stored.ok || !stored.data) {
      return;
    }
    void syncActivity(stored.data);
  });
}

export async function beginActivity(): Promise<void> {
  bindActivity();
  if (task || AppState.currentState !== "active" || !ContinuedProcessing.isAvailable()) {
    return;
  }

  generateTicks = 0;
  lastUploadSync = 0;
  try {
    const next = await ContinuedProcessing.start({
      title: i18n.t("job.waitingInQueue"),
      subtitle: "",
      total: TOTAL,
    });
    task = isAborted() ? null : next;
    if (!task) {
      await next.complete(false);
    }
  } catch {
    task = null;
  }
}

export async function beginActivityForResume(): Promise<void> {
  const stored = loadPersisted();
  if (!stored.ok || !stored.data || isTerminalStatus(stored.data.status)) {
    return;
  }
  await beginActivity();
  await syncActivity(stored.data);
}

export async function syncActivity(snapshot: PersistedJob): Promise<void> {
  if (!task || isTerminalStatus(snapshot.status)) {
    return;
  }

  const next = presentation(snapshot);
  if (snapshot.status === "UPLOADING") {
    const now = Date.now();
    if (now - lastUploadSync < 250 && next.completed < 89) {
      return;
    }
    lastUploadSync = now;
  }

  try {
    await task.update(next);
  } catch {
    // The system UI is best-effort; the job itself continues.
  }
}

export async function endActivity(success: boolean): Promise<void> {
  const current = task;
  task = null;
  try {
    await current?.complete(success);
  } catch {
    // Already finished by the system.
  }
}

function presentation(snapshot: PersistedJob): {
  completed: number;
  title: string;
  subtitle: string;
} {
  if (
    snapshot.status === "CREATED" ||
    snapshot.status === "QUEUED" ||
    snapshot.status === "ADMITTED"
  ) {
    return {
      completed: 0,
      title: i18n.t("job.waitingInQueue"),
      subtitle: "",
    };
  }

  if (snapshot.status === "UPLOAD_READY" || snapshot.status === "UPLOADING") {
    const received = snapshot.upload?.offset ?? 0;
    const percent =
      snapshot.byteSize > 0
        ? Math.min(100, Math.max(0, Math.round((received / snapshot.byteSize) * 100)))
        : 0;
    const uploading = snapshot.status === "UPLOADING" && received > 0;
    return {
      completed: uploading ? Math.min(89, Math.max(1, Math.round(percent * 0.89))) : 1,
      title: i18n.t("job.uploading"),
      subtitle: uploading ? i18n.t("job.uploadingPercent", { percent }) : "",
    };
  }

  if (isServerOwnedStatus(snapshot.status)) {
    generateTicks += 1;
  }

  return {
    completed: Math.min(99, 90 + generateTicks),
    title: i18n.t("job.generatingNotes"),
    subtitle: "",
  };
}
