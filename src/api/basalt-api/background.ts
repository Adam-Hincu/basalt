import { requireOptionalNativeModule } from "expo";

import i18n from "@/i18n";
import type { JobStatus } from "./types";
import {
  isCleanupStatus,
  isQueuedStatus,
  isServerOwnedStatus,
  isTerminalStatus,
  jobStatusRank,
} from "./types";

type Native = {
  start(title: string, subtitle: string, userInitiated: boolean): void;
  update(title: string, subtitle: string, completed: number, total: number): void;
  end(success: boolean): void;
};

const native = requireOptionalNativeModule<Native>("BackgroundWork");

let running = false;
let completed = 0;

export function startBackgroundWork(origin: "user" | "resume") {
  if (running) {
    return;
  }
  running = true;
  completed = 0;
  native?.start(
    i18n.t("basaltApi.background.title"),
    i18n.t("basaltApi.background.starting"),
    origin === "user",
  );
}

export function updateBackgroundWork(status: JobStatus, uploadPercent?: number) {
  if (!running) {
    return;
  }
  completed = nextCompleted(status, uploadPercent);
  native?.update(i18n.t("basaltApi.background.title"), subtitleFor(status), completed, 100);
}

export function endBackgroundWork(success: boolean) {
  if (!running) {
    return;
  }
  running = false;
  completed = 0;
  native?.end(success);
}

function subtitleFor(status: JobStatus): string {
  if (isQueuedStatus(status)) {
    return i18n.t("basaltApi.background.queued");
  }
  if (status === "UPLOAD_READY" || status === "UPLOADING") {
    return i18n.t("basaltApi.background.uploading");
  }
  if (isCleanupStatus(status)) {
    return i18n.t("basaltApi.background.finishing");
  }
  if (isServerOwnedStatus(status)) {
    return i18n.t("basaltApi.background.processing");
  }
  return i18n.t("basaltApi.background.finishing");
}

function nextCompleted(status: JobStatus, uploadPercent?: number): number {
  if (isTerminalStatus(status)) {
    return 100;
  }
  if (status === "UPLOADING") {
    const percent =
      typeof uploadPercent === "number" && Number.isFinite(uploadPercent)
        ? Math.min(100, Math.max(0, uploadPercent))
        : 0;
    return Math.max(completed, 20 + Math.round((percent / 100) * 50));
  }

  const base = Math.min(94, jobStatusRank(status) * 8);
  const cap = Math.min(94, base + 7);
  if (completed < base) {
    return base;
  }
  return Math.min(cap, completed + 1);
}
