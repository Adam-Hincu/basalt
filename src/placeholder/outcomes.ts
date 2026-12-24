import type { ChatProblem } from "@/pages/chat/chat-problem";
import type { GenerationProblem } from "@/generation";
import { createStore } from "@/store";

/**
 * How the placeholder sources behave, so that every state can be seen before
 * there is a backend. Only they and the development tools use it: it goes away
 * together with them.
 */
export type Outcomes = {
  signIn: "works" | "fails" | "waits";
  /** Renaming, pinning, and deleting. */
  library: "works" | "fails";
  chat: "works" | "waits" | ChatProblem;
  generation: "works" | GenerationProblem;
  /** Playing a recording. */
  audio: "works" | "waits" | "fails" | "missing";
};

export const everythingWorks: Outcomes = {
  signIn: "works",
  library: "works",
  chat: "works",
  generation: "works",
  audio: "works",
};

export const outcomes = createStore<Outcomes>(everythingWorks);
