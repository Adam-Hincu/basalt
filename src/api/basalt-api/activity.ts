import { after, type LiveActivity } from "expo-widgets";

import i18n from "@/i18n";

import type { JobActivityProps } from "./job-activity";
import JobActivity from "./job-activity";
import { onJobChange } from "./notify";
import { loadPersisted } from "./persist";
import type { JobStatus, PersistedJob } from "./types";
import { isTerminalStatus } from "./types";

const DEEP_LINK = "basalt://";
const STALE_MS = 15 * 60 * 1000;
/** How long a finished job stays on the Lock Screen. */
const CONCLUDED_MS = 10 * 60 * 1000;

const GENERATE_PROGRESS: Record<JobStatus, number> = {
  CREATED: 0,
  QUEUED: 0,
  ADMITTED: 0,
  UPLOAD_READY: 0,
  UPLOADING: 0,
  FILE_VERIFYING: 0.5,
  FILE_PROCESSING: 0.62,
  RUNNING_PRIMARY: 0.75,
  RUNNING_FALLBACK: 0.88,
  CLEANUP: 0.94,
  CLEANUP_RETRYING: 0.97,
  SUCCEEDED: 1,
  FAILED: 1,
};

let started = false;
let instance: LiveActivity<JobActivityProps> | null = null;
let lastKey = "";
let syncing = false;
let queued = false;
let publishEpoch = 0;
let noteTitle: string | null = null;
/** Activities showing a final state: left alone until the system removes them. */
const concluded = new Set<string>();

/** Names the note being generated, shown as the activity's title. */
export function setActivityNoteTitle(title: string | null) {
  const next = title?.trim() || null;
  if (next === noteTitle) {
    return;
  }
  noteTitle = next;
  lastKey = "";
  void syncActivity();
}

/**
 * Shows the job's outcome on the running activity and lets it linger on the
 * Lock Screen, instead of vanishing the moment the job ends.
 */
export async function concludeActivity(outcome: "done" | "failed", title?: string | null) {
  publishEpoch += 1;
  lastKey = "";
  const activity = instance ?? JobActivity.getInstances().find((item) => !concluded.has(item.getId())) ?? null;
  instance = null;
  if (!activity) {
    return;
  }
  const id = activity.getId();
  concluded.add(id);
  const props: JobActivityProps = {
    state: outcome,
    title: title?.trim() || noteTitle || i18n.t("liveActivity.title"),
    subtitle: i18n.t(outcome === "done" ? "liveActivity.done" : "liveActivity.failed"),
    progress: 1,
    spinning: false,
    stopLabel: i18n.t("liveActivity.stop"),
  };
  noteTitle = null;
  try {
    await activity.end(after(new Date(Date.now() + CONCLUDED_MS)), props);
  } catch {
    // The system may already have removed it.
  }
}

export function startActivityRuntime() {
  if (started) {
    return;
  }
  started = true;

  onJobChange(() => {
    void syncActivity();
  });

  void prepareAndSync();
}

async function prepareAndSync() {
  await syncActivity();
}

async function syncActivity() {
  if (syncing) {
    queued = true;
    return;
  }
  syncing = true;
  try {
    do {
      queued = false;
      await publishActivity();
    } while (queued);
  } finally {
    syncing = false;
  }
}

async function publishActivity() {
  const generation = publishEpoch;
  const stored = loadPersisted();
  const snapshot = stored.ok ? stored.data : null;
  const active = snapshot != null && !isTerminalStatus(snapshot.status);

  if (!active) {
    lastKey = "";
    await endActivity();
    return;
  }

  const props = propsFrom(snapshot);
  const key = `${props.title}:${props.subtitle}:${Math.round(props.progress * 100)}:${props.spinning}`;
  const staleDate = new Date(Date.now() + STALE_MS);

  if (!instance) {
    instance = JobActivity.getInstances().find((item) => !concluded.has(item.getId())) ?? null;
  }

  if (generation !== publishEpoch) {
    return;
  }

  if (instance) {
    if (key !== lastKey) {
      lastKey = key;
      await instance.update(props, staleDate);
    }
    return;
  }

  // A new job replaces the previous job's lingering outcome.
  for (const previous of JobActivity.getInstances()) {
    if (concluded.has(previous.getId())) {
      concluded.delete(previous.getId());
      void previous.end("immediate").catch(() => {});
    }
  }
  lastKey = key;
  instance = JobActivity.start(props, DEEP_LINK, staleDate);
}

export function dismissActivity(): Promise<void> {
  publishEpoch += 1;
  lastKey = "";
  return endActivity();
}

async function endActivity() {
  const seen = new Set<string>();
  const running: LiveActivity<JobActivityProps>[] = [];
  for (const activity of [instance, ...JobActivity.getInstances()]) {
    if (!activity) {
      continue;
    }
    const id = activity.getId();
    if (seen.has(id) || concluded.has(id)) {
      continue;
    }
    seen.add(id);
    running.push(activity);
  }
  instance = null;
  await Promise.all(
    running.map(async (activity) => {
      try {
        await activity.end("immediate");
      } catch {
        // Activity may already have been dismissed by the system.
      }
    }),
  );
}

function propsFrom(snapshot: PersistedJob): JobActivityProps {
  const phase = phaseOf(snapshot.status);
  const uploadRatio = snapshot.byteSize > 0 ? snapshot.upload?.offset ?? 0 : 0;
  const uploadPercent = Math.min(100, Math.max(0, Math.round((uploadRatio / snapshot.byteSize) * 100)));

  let progress = 0;
  let spinning = false;
  let subtitle = i18n.t("liveActivity.queue");

  if (phase === "queue") {
    spinning = true;
  } else if (phase === "upload") {
    progress = 0.5 * Math.min(1, Math.max(0, uploadRatio / snapshot.byteSize));
    subtitle = i18n.t("liveActivity.uploading", { percent: uploadPercent });
  } else {
    progress = GENERATE_PROGRESS[snapshot.status] ?? 0.5;
    subtitle = i18n.t("liveActivity.generating");
  }

  return {
    state: "active",
    title: noteTitle ?? i18n.t("liveActivity.title"),
    subtitle,
    progress,
    spinning,
    stopLabel: i18n.t("liveActivity.stop"),
  };
}

function phaseOf(status: JobStatus): "queue" | "upload" | "generate" {
  if (status === "UPLOADING") {
    return "upload";
  }
  if (
    status === "CREATED" ||
    status === "QUEUED" ||
    status === "ADMITTED" ||
    status === "UPLOAD_READY"
  ) {
    return "queue";
  }
  return "generate";
}
