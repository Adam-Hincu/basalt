import { Asset } from "expo-asset";
import { File } from "expo-file-system";
import { type LiveActivity, widgetsDirectory } from "expo-widgets";

import i18n from "@/i18n";

import type { JobActivityProps } from "./job-activity";
import JobActivity from "./job-activity";
import { onJobChange } from "./notify";
import { loadPersisted } from "./persist";
import type { JobStatus, PersistedJob } from "./types";
import { isTerminalStatus } from "./types";

const ICON_NAME = "app-icon.png";
const DEEP_LINK = "basalt://";
const STALE_MS = 15 * 60 * 1000;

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
let iconUri: string | null = null;
let instance: LiveActivity<JobActivityProps> | null = null;
let lastKey = "";
let syncing = false;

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
  iconUri = await ensureIcon();
  await syncActivity();
}

async function syncActivity() {
  if (syncing) {
    return;
  }
  syncing = true;
  try {
    await publishActivity();
  } finally {
    syncing = false;
  }
}

async function publishActivity() {
  if (!iconUri) {
    iconUri = await ensureIcon();
  }

  const stored = loadPersisted();
  const snapshot = stored.ok ? stored.data : null;
  const active = snapshot != null && !isTerminalStatus(snapshot.status);

  if (!active || !iconUri) {
    lastKey = "";
    const finalProps =
      snapshot && iconUri && isTerminalStatus(snapshot.status)
        ? propsFrom(snapshot, iconUri)
        : undefined;
    await endActivity(finalProps);
    return;
  }

  const props = propsFrom(snapshot, iconUri);
  const key = `${props.subtitle}:${Math.round(props.progress * 100)}:${props.spinning}`;
  const staleDate = new Date(Date.now() + STALE_MS);

  if (!instance) {
    instance = JobActivity.getInstances()[0] ?? null;
  }

  if (instance) {
    if (key !== lastKey) {
      lastKey = key;
      await instance.update(props, staleDate);
    }
    return;
  }

  lastKey = key;
  instance = JobActivity.start(props, DEEP_LINK, staleDate);
}

async function endActivity(finalProps?: JobActivityProps) {
  const running = instance ?? JobActivity.getInstances()[0] ?? null;
  instance = null;
  if (!running) {
    return;
  }
  try {
    await running.end(finalProps ? "default" : "immediate", finalProps);
  } catch {
    // Activity may already have been dismissed by the system.
  }
}

function propsFrom(snapshot: PersistedJob, uri: string): JobActivityProps {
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
    iconUri: uri,
    title: i18n.t("liveActivity.title"),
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

async function ensureIcon(): Promise<string | null> {
  if (!widgetsDirectory) {
    return null;
  }

  try {
    const dest = new File(widgetsDirectory, ICON_NAME);
    if (!dest.parentDirectory.exists) {
      dest.parentDirectory.create({ intermediates: true, idempotent: true });
    }
    const asset = Asset.fromModule(require("@/assets/logo/app-icon.png"));
    await asset.downloadAsync();
    if (!asset.localUri) {
      return dest.exists ? dest.uri : null;
    }

    const source = new File(asset.localUri);
    if (!source.exists) {
      return dest.exists ? dest.uri : null;
    }

    if (dest.exists) {
      dest.delete();
    }
    source.copySync(dest);
    return dest.uri;
  } catch {
    return null;
  }
}
