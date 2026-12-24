import type { LibraryItem } from "@/library";

export type GenerationProblem =
  | "general"
  | "offline"
  | "busy"
  | "noSpeech"
  | "file";

/** Where a recording is on its way to being a note. */
export type GenerationStep =
  /** Waits for the server. */
  | { step: "queued" }
  | { step: "uploading"; progress: number }
  /** Lost the connection halfway through the upload. Goes on by itself. */
  | { step: "offline"; progress: number }
  | { step: "generating" };

export type Generation =
  | GenerationStep
  /** Waits for another recording on this iPhone. */
  | { step: "inLine"; behindId: string }
  /** Generating for longer than usual. */
  | { step: "slow" }
  | { step: "failed"; problem: GenerationProblem };

export type GenerationResult =
  /** Markdown. */
  | { ok: true; notes: string }
  | { ok: false; problem: GenerationProblem };

/**
 * What turns a recording into notes. `generation.ts` names the one in use: the
 * Basalt API's `process()` goes there, with `from-job.ts` to translate, and
 * nothing in the UI changes.
 */
export type GenerationSource = (
  recording: LibraryItem,
  report: (step: GenerationStep) => void,
  signal: AbortSignal,
) => Promise<GenerationResult>;
