import { outcomes } from "@/placeholder/outcomes";
import { wait } from "@/placeholder/wait";

import type { GenerationSource } from "./types";

const UPLOAD_MS = 5000;
const UPLOAD_STEPS = 25;
const GENERATE_MS = 6000;

/** Goes through the steps with timers, and writes a sample note. */
export const placeholderGenerationSource: GenerationSource = async (
  _recording,
  report,
  signal,
) => {
  const outcome = outcomes.get().generation;
  report({ step: "queued" });
  await wait(1200, signal);
  if (outcome === "offline" || outcome === "busy") {
    return { ok: false, problem: outcome };
  }

  for (let sent = 0; sent <= UPLOAD_STEPS && !signal.aborted; sent += 1) {
    report({ step: "uploading", progress: sent / UPLOAD_STEPS });
    await wait(UPLOAD_MS / UPLOAD_STEPS, signal);
  }

  report({ step: "generating" });
  await wait(GENERATE_MS, signal);
  if (outcome !== "works") return { ok: false, problem: outcome };

  const { SAMPLE_NOTES } = await import(
    "@/pages/shared/placeholder-data/notes/samples"
  );
  return { ok: true, notes: SAMPLE_NOTES[0] };
};
