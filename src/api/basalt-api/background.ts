import { requireNativeModule } from "expo";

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

let running = false;

export function startBackgroundWork(origin: "user" | "resume") {
  if (running) {
    return;
  }
  running = true;
  native()?.start(
    i18n.t("basaltApi.background.title"),
    i18n.t("basaltApi.background.starting"),
    origin === "user",
  );
}

export function updateBackgroundWork(status: JobStatus, uploadPercent?: number) {
  if (!running) {
    return;
  }
  native()?.update(
    i18n.t("basaltApi.background.title"),
    subtitleFor(status),
    completedFor(status, uploadPercent),
    100,
  );
}

export function endBackgroundWork(success: boolean) {
  if (!running) {
    return;
  }
  running = false;
  native()?.end(success);
}

function native(): Native | null {
  try {
    return requireNativeModule<Native>("BackgroundWork");
  } catch {
    return null;
  }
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

function completedFor(status: JobStatus, uploadPercent?: number): number {
  if (isTerminalStatus(status)) {
    return 100;
  }
  if (status === "UPLOADING") {
    const percent =
      typeof uploadPercent === "number" && Number.isFinite(uploadPercent)
        ? Math.min(100, Math.max(0, uploadPercent))
        : 0;
    return 30 + Math.round((percent / 100) * 30);
  }
  return Math.min(95, jobStatusRank(status) * 8 + (Math.floor(Date.now() / 4_000) % 5));
}
