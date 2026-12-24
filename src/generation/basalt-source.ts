import { process, stop } from "@/api/basalt-api";
import { isCancelled } from "@/api/basalt-api/cancel-state";
import { isOnline } from "@/api/basalt-api/connection";
import { onJobChange } from "@/api/basalt-api/notify";
import { clearPersisted, loadPersisted } from "@/api/basalt-api/persist";
import { isTerminalStatus, type PersistedJob } from "@/api/basalt-api/types";
import { audioName } from "@/library/files";
import type { LibraryItem } from "@/library";
import { wait } from "@/placeholder/wait";
import { getPreferences } from "@/preferences";
import { File } from "expo-file-system";

import { problemFromError, stepFromJob } from "./from-job";
import type { GenerationResult, GenerationSource } from "./types";

/** How long until it looks again whether there is a connection. */
const RETRY_MS = 4000;

/** What the connection interrupts, and what goes on where it was. */
const passing = new Set(["NETWORK", "TIMEOUT", "UPLOAD", "AUTH_UNAVAILABLE"]);

function storedJob(): PersistedJob | null {
  const stored = loadPersisted();
  return stored.ok ? stored.data : null;
}

const isFor = (job: PersistedJob, { audioUri }: LibraryItem) =>
  !!audioUri && audioName(job.fileUri) === audioName(audioUri);

/** Uploads a recording to the Basalt API, and waits for its notes. */
export const basaltGenerationSource: GenerationSource = async (
  recording,
  report,
  signal,
) => {
  const file = recording.audioUri ? new File(recording.audioUri) : null;
  if (!file?.exists) return { ok: false, problem: "file" };

  const before = storedJob();
  // Left from before: its notes are there already, or it had failed. One that
  // cannot be read is no use either.
  if (!before || isTerminalStatus(before.status)) clearPersisted();
  // For a recording that was deleted since.
  else if (!isFor(before, recording)) await stop("replaced");

  let started = false;
  let stopped = () => {};
  const stoppedOutside = new Promise<GenerationResult>((resolve) => {
    stopped = () => resolve({ ok: false, problem: "stopped" });
  });
  const unsubscribe = onJobChange(() => {
    const job = storedJob();
    if (job && isFor(job, recording)) {
      started = true;
      const step = stepFromJob(job, isOnline());
      if (step) report(step);
    } else if (started && isCancelled()) {
      // From the Live Activity.
      stopped();
    }
  });
  const abort = () => {
    void stop();
    stopped();
  };
  signal.addEventListener("abort", abort);

  const work = async (): Promise<GenerationResult> => {
    const { language, customRules } = getPreferences();
    for (;;) {
      const result = await process({
        fileUri: file.uri,
        fileName: file.name,
        mimeType: "audio/mp4",
        byteSize: file.size,
        title: recording.title,
        language: language ?? undefined,
        instructions: customRules.trim() || undefined,
      });
      if (result.ok) return { ok: true, notes: result.data.result?.text ?? "" };
      const { error } = result;
      if (error.code === "CANCELLED" || signal.aborted) {
        return { ok: false, problem: "stopped" };
      }
      const job = storedJob();
      const goesOn =
        error.retryable &&
        passing.has(error.code) &&
        !!job &&
        isFor(job, recording) &&
        !isTerminalStatus(job.status);
      if (!goesOn) {
        console.error("Generating notes failed", error);
        return { ok: false, problem: problemFromError(error) };
      }
      await wait(RETRY_MS, signal);
    }
  };

  try {
    return await Promise.race([work(), stoppedOutside]);
  } finally {
    unsubscribe();
    signal.removeEventListener("abort", abort);
  }
};

export type LeftOver =
  /** Still going on at the server, or on its way there. */
  | { state: "running"; audio: string }
  | { state: "ended"; audio: string; result: GenerationResult };

/** The job from the last time the app was open. */
export function leftOverJob(): LeftOver | null {
  const stored = storedJob();
  if (!stored) return null;
  const audio = audioName(stored.fileUri);
  if (!isTerminalStatus(stored.status)) return { state: "running", audio };
  const { job } = stored;
  return {
    state: "ended",
    audio,
    result:
      stored.status === "SUCCEEDED" && job?.result
        ? { ok: true, notes: job.result.text }
        : {
            ok: false,
            problem: problemFromError(job?.error ?? { code: "JOB_FAILED" }),
          },
  };
}

export const forgetLeftOver = () => void clearPersisted();
