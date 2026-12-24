import { becomeNote, becomeRecording, findItem } from "@/library";
import { forgetNoteContent, saveNoteContent } from "@/note-content";
import { createStore, useStore } from "@/store";

import { placeholderGenerationSource } from "./placeholder-source";
import type { Generation, GenerationSource } from "./types";

/** Swap this for the Basalt API to wire generating up. */
const source: GenerationSource = placeholderGenerationSource;

/** After this long the card says that it can take a few minutes. */
const SLOW_MS = 60_000;

type Generations = Readonly<Record<string, Generation>>;

/** By recording. Only the ones that wait, run, or failed. */
export const generationStore = createStore<Generations>({});

/** One at a time, as the Basalt API takes them. The rest wait in this order. */
let running: { id: string; controller: AbortController } | null = null;
let line: string[] = [];

function set(id: string, generation: Generation | null) {
  const { [id]: _previous, ...others } = generationStore.get();
  generationStore.set(generation ? { ...others, [id]: generation } : others);
}

/** Everyone in the line, with who is ahead of them. */
function showLine() {
  let ahead = running?.id;
  for (const id of line) {
    if (ahead) set(id, { step: "inLine", behindId: ahead });
    ahead = id;
  }
}

async function run(id: string) {
  const recording = findItem(id);
  if (!recording) return next();

  const controller = new AbortController();
  running = { id, controller };
  set(id, { step: "queued" });
  showLine();

  let slow: ReturnType<typeof setTimeout> | undefined;
  const result = await source(
    recording,
    (step) => {
      if (controller.signal.aborted) return;
      clearTimeout(slow);
      set(id, step);
      if (step.step === "generating") {
        slow = setTimeout(() => set(id, { step: "slow" }), SLOW_MS);
      }
    },
    controller.signal,
  ).catch((error: unknown) => {
    console.error("Generating notes failed", error);
    return { ok: false, problem: "general" } as const;
  });
  clearTimeout(slow);
  // Stopped: the next one has already started.
  if (controller.signal.aborted) return;

  running = null;
  if (result.ok) {
    saveNoteContent(id, result.notes);
    becomeNote(id);
    set(id, null);
  } else {
    set(id, { step: "failed", problem: result.problem });
  }
  next();
}

function next() {
  const [id, ...rest] = line;
  line = rest;
  if (id) void run(id);
}

/** Starts, or gets in line behind the one that runs. Also to try again. */
export function startGeneration(id: string) {
  if (running?.id === id || line.includes(id)) return;
  if (running) {
    line = [...line, id];
    showLine();
    return;
  }
  void run(id);
}

/** The recording stays as it was. */
export function stopGeneration(id: string) {
  set(id, null);
  if (running?.id === id) {
    running.controller.abort();
    running = null;
    next();
    return;
  }
  line = line.filter((other) => other !== id);
  showLine();
}

/** For notes that came out empty. */
export function generateAgain(id: string) {
  forgetNoteContent(id);
  becomeRecording(id);
  startGeneration(id);
}

export const useGeneration = (id: string): Generation | undefined =>
  useStore(generationStore, (generations) => generations[id]);

/** What a row in the sidebar shows. */
export const useGenerationBadge = (id: string) =>
  useStore(generationStore, ({ [id]: generation }) => {
    if (!generation) return null;
    return generation.step === "failed" ? "failed" : "running";
  });
