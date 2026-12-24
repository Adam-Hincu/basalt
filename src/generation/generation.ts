import {
  becomeNote,
  becomeRecording,
  findItem,
  hasDefaultTitle,
  libraryStore,
  type LibraryItem,
} from "@/library";
import { audioName } from "@/library/files";
import { forgetNoteContent, saveNoteContent } from "@/note-content";
import { usesSampleData } from "@/placeholder/sample-data";
import { createStore, useStore } from "@/store";

import {
  basaltGenerationSource,
  forgetLeftOver,
  leftOverJob,
} from "./basalt-source";
import { placeholderGenerationSource } from "./placeholder-source";
import { readNotes } from "./read-notes";
import type { Generation, GenerationResult, GenerationSource } from "./types";

const source: GenerationSource = usesSampleData
  ? placeholderGenerationSource
  : basaltGenerationSource;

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

/** What became of it: a note, a problem to show, or just the recording again. */
function settle(id: string, result: GenerationResult) {
  if (!result.ok) {
    const { problem } = result;
    set(id, problem === "stopped" ? null : { step: "failed", problem });
    return;
  }
  const item = findItem(id);
  if (!item) return set(id, null);
  try {
    const { title, description, content } = readNotes(result.notes);
    const generatedAt = new Date().toISOString();
    saveNoteContent(id, generatedAt, content);
    becomeNote(id, {
      // A name that the person chose stays.
      title: title && hasDefaultTitle(item.title) ? title : item.title,
      description,
      generatedAt,
    });
    set(id, null);
  } catch (error) {
    console.error("The notes could not be saved", error);
    set(id, { step: "failed", problem: "general" });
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
  settle(id, result);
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

/** Everything, for when someone signs out. */
export function stopAllGenerations() {
  line = [];
  if (running) stopGeneration(running.id);
  generationStore.set({});
}

/** Of recordings that are gone. */
export function stopGenerationsWithout(items: readonly LibraryItem[]) {
  for (const id of Object.keys(generationStore.get())) {
    if (!items.some((item) => item.id === id)) stopGeneration(id);
  }
}

/** Goes on with what was running when the app was last open. */
export function resumeGeneration(signedIn: boolean) {
  const job = leftOverJob();
  if (!job) return;
  const item = libraryStore
    .get()
    .items.find(({ audioUri }) => !!audioUri && audioName(audioUri) === job.audio);
  // From the development tools, or deleted since.
  if (!item || running?.id === item.id || line.includes(item.id)) return;

  if (job.state === "running") {
    if (signedIn && item.kind === "recording") startGeneration(item.id);
    return;
  }
  if (item.kind === "recording" && !generationStore.get()[item.id]) {
    settle(item.id, job.result);
  }
  forgetLeftOver();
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
