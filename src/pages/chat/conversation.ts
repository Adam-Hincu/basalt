import { chat } from "@/api/basalt-api";
import type { ChatMessage } from "@/api/basalt-api/chat-stream";
import { loadNoteContent } from "@/note-content";
import { usesSampleData } from "@/placeholder/sample-data";
import { createStore, useStore } from "@/store";

import { problemFromError, type ChatProblem } from "./chat-problem";
import { PLACEHOLDER_CONVERSATIONS } from "./placeholder-conversations";
import { placeholderChat } from "./placeholder-source";

const ask: typeof chat = usesSampleData ? placeholderChat : chat;

/** How often a growing answer is drawn again. */
const DRAW_MS = 80;

/** Asked of the model when an answer got too long. Not shown. */
const CONTINUE_PROMPT = "Continue exactly where you stopped.";

export type ExchangeState =
  /** Nothing of the answer yet. `since` in ms. */
  | { step: "waiting"; since: number }
  | { step: "answering" }
  | { step: "done" }
  | { step: "problem"; problem: ChatProblem };

export type Exchange = {
  id: string;
  prompt: string;
  response: string;
  state: ExchangeState;
};

type Conversations = Readonly<Record<string, readonly Exchange[]>>;

/** By note. Kept until the app quits, so a chat goes on while another is open. */
export const conversationStore = createStore<Conversations>(
  usesSampleData ? PLACEHOLDER_CONVERSATIONS : {},
);

const attempts = new Map<string, AbortController>();
const none: readonly Exchange[] = [];

const exchangesOf = (noteId: string) =>
  conversationStore.get()[noteId] ?? none;

function setExchanges(noteId: string, exchanges: readonly Exchange[]) {
  conversationStore.set({ ...conversationStore.get(), [noteId]: exchanges });
}

function updateLast(noteId: string, change: Partial<Exchange>) {
  const all = exchangesOf(noteId);
  const last = all.at(-1);
  if (last) setExchanges(noteId, [...all.slice(0, -1), { ...last, ...change }]);
}

export const isAnswering = (exchange: Exchange | undefined) =>
  exchange?.state.step === "waiting" || exchange?.state.step === "answering";

/** The whole conversation as the model reads it. Ends with a question. */
function messagesOf(exchanges: readonly Exchange[], goOn: boolean) {
  const messages: ChatMessage[] = [];
  exchanges.forEach(({ prompt, response }, index) => {
    const last = index === exchanges.length - 1;
    // A question that was never answered would leave two in a row.
    if (!last && !response) return;
    messages.push({ role: "user", text: prompt });
    if (response && (!last || goOn)) {
      messages.push({ role: "assistant", text: response });
    }
  });
  if (goOn) messages.push({ role: "user", text: CONTINUE_PROMPT });
  return messages;
}

/** Answers the last question, or goes on with an answer that got too long. */
async function answer(noteId: string, goOn = false) {
  const controller = new AbortController();
  attempts.set(noteId, controller);
  const current = () => attempts.get(noteId) === controller;

  const before = goOn ? (exchangesOf(noteId).at(-1)?.response ?? "") : "";
  updateLast(noteId, {
    response: before,
    state: goOn ? { step: "answering" } : { step: "waiting", since: Date.now() },
  });
  const messages = messagesOf(exchangesOf(noteId), goOn);

  let drawnAt = 0;
  let text = "";
  const finish = (state: ExchangeState) => {
    if (!current()) return;
    attempts.delete(noteId);
    updateLast(noteId, { response: before + text, state });
  };

  const note = await loadNoteContent(noteId);
  if (!current()) return;
  if (note === null) {
    return finish({ step: "problem", problem: "offline" });
  }

  const result = await ask({
    note,
    messages,
    signal: controller.signal,
    onText: (soFar) => {
      if (!current()) return;
      text = soFar;
      const now = Date.now();
      if (now - drawnAt < DRAW_MS) return;
      drawnAt = now;
      updateLast(noteId, {
        response: before + soFar,
        state: { step: "answering" },
      });
    },
  }).catch((error: unknown) => {
    console.error("The chat failed", error);
    return {
      ok: false,
      error: { code: "INTERNAL", message: "", retryable: false },
    } as const;
  });

  if (!result.ok) {
    return finish({
      step: "problem",
      problem: problemFromError(result.error, (before + text).length > 0),
    });
  }
  text = result.data.text;
  finish(
    result.data.finishReason === "length"
      ? { step: "problem", problem: "length" }
      : { step: "done" },
  );
}

/** One answer at a time. */
export function sendMessage(noteId: string, prompt: string) {
  const all = exchangesOf(noteId);
  if (isAnswering(all.at(-1))) return;
  setExchanges(noteId, [
    ...all,
    {
      id: String(all.length),
      prompt,
      response: "",
      state: { step: "waiting", since: Date.now() },
    },
  ]);
  void answer(noteId);
}

/** Keeps what there is of the answer. */
export function stopAnswer(noteId: string) {
  const controller = attempts.get(noteId);
  attempts.delete(noteId);
  controller?.abort();
  if (isAnswering(exchangesOf(noteId).at(-1))) {
    updateLast(noteId, { state: { step: "problem", problem: "stopped" } });
  }
}

/** For when someone signs out. */
export function forgetConversations() {
  for (const controller of attempts.values()) controller.abort();
  attempts.clear();
  conversationStore.set({});
}

/** Answers again from the start, or goes on if the answer got too long. */
export function resolveProblem(noteId: string) {
  const last = exchangesOf(noteId).at(-1);
  if (last?.state.step !== "problem") return;
  void answer(noteId, last.state.problem === "length");
}

/** A note's one conversation. */
export const useConversation = (noteId: string) =>
  useStore(conversationStore, (all) => all[noteId] ?? none);
