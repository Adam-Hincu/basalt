import type { LiveActivity } from "expo-widgets";
import { AppState } from "react-native";

import { liveActivity } from "@/constants/tokens";
import i18n from "@/i18n";

import { prepareWidgetImages, type WidgetImages } from "../widget-images";
import { activityState, type JobActivityState } from "./activity-state";
import { isOnline } from "./connection";
import JobActivity, { type JobActivityProps } from "./job-activity";
import { onJobChange } from "./notify";
import { loadPersisted } from "./persist";
import { STOP_TARGET } from "./targets";
import { isTerminalStatus } from "./types";

const DEEP_LINK = "basalt://";
const STALE_MS = 15 * 60 * 1000;

let started = false;
let instance: LiveActivity<JobActivityProps> | null = null;
let lastKey = "";
let syncing = false;
let queued = false;
let publishEpoch = 0;
/** Shown whatever the job does. Only for the development tools. */
let preview: JobActivityState | null = null;

export function startActivityRuntime() {
  if (started) {
    return;
  }
  started = true;

  onJobChange(() => {
    void syncActivity();
  });
  // How it ended stays on the Lock Screen until the app is open again.
  AppState.addEventListener("change", (state) => {
    if (state === "active") {
      void syncActivity();
    }
  });

  void syncActivity();
}

export function previewJobActivity(state: JobActivityState | null) {
  preview = state;
  void syncActivity();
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
  } catch (error) {
    // Live Activities can be off for the app. Jobs run without one.
    console.error("The Live Activity failed", error);
  } finally {
    syncing = false;
  }
}

/** What to show now, or null for nothing. */
function currentState(): JobActivityState | null {
  if (preview) {
    return preview;
  }
  const stored = loadPersisted();
  const snapshot = stored.ok ? stored.data : null;
  if (!snapshot) {
    return null;
  }
  // In the app the page says how it ended. Outside of it, this has to.
  const ended = isTerminalStatus(snapshot.status);
  if (ended && (AppState.currentState === "active" || !instance)) {
    return null;
  }
  return activityState(snapshot, isOnline());
}

async function publishActivity() {
  const generation = publishEpoch;
  const images = await prepareWidgetImages();
  if (generation !== publishEpoch) {
    return;
  }

  instance ??= JobActivity.getInstances()[0] ?? null;
  const state = currentState();
  if (!state) {
    lastKey = "";
    await endActivity();
    return;
  }

  const props = propsFrom(state, images);
  const key = `${props.title}:${props.subtitle}:${Math.round((props.progress ?? 0) * 100)}`;
  if (instance && key === lastKey) {
    return;
  }

  lastKey = key;
  const staleDate = new Date(Date.now() + STALE_MS);
  if (instance) {
    await instance.update(props, staleDate);
  } else {
    instance = JobActivity.start(props, DEEP_LINK, staleDate);
  }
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
    if (seen.has(id)) {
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

type Content = Pick<JobActivityProps, "title" | "subtitle" | "progress" | "symbol">;

function contentOf(state: JobActivityState): Content {
  const title = i18n.t("liveActivity.title");

  switch (state.step) {
    case "queue":
      return { title, subtitle: i18n.t("liveActivity.queue"), progress: 0 };
    case "upload":
      return {
        title,
        subtitle: i18n.t("liveActivity.uploading", {
          percent: Math.round(state.progress * 100),
        }),
        // The upload is the first half of it.
        progress: state.progress / 2,
      };
    case "generate":
      return {
        title,
        subtitle: i18n.t("liveActivity.generating"),
        progress: state.progress,
      };
    case "offline":
      return {
        title,
        subtitle: i18n.t("liveActivity.waiting"),
        symbol: "wifi.slash",
      };
    case "done":
      return {
        title: i18n.t("liveActivity.ready"),
        subtitle: state.name ?? i18n.t("liveActivity.openDescription"),
        symbol: "checkmark",
      };
    case "failed":
      return {
        title: i18n.t("liveActivity.failed"),
        subtitle: i18n.t("liveActivity.failedDescription"),
        symbol: "exclamationmark.triangle",
      };
  }
}

function propsFrom(
  state: JobActivityState,
  { icon, logo }: WidgetImages,
): JobActivityProps {
  return {
    iconUri: icon ?? undefined,
    logoUri: logo ?? undefined,
    stopLabel: i18n.t("liveActivity.stop"),
    stopTarget: STOP_TARGET,
    style: liveActivity,
    ...contentOf(state),
  };
}
