import type { BasaltResult } from "@/api/basalt-api/types";
import type { ChatInput, ChatReply } from "@/api/basalt-api/chat-stream";
import { outcomes } from "@/placeholder/outcomes";
import { wait } from "@/placeholder/wait";

import type { ChatProblem } from "./chat-problem";
import { PLACEHOLDER_ANSWERS } from "./placeholder-answers";

const THINK_MS = 900;
const CHUNK_MS = 100;
const CHUNKS = 14;

const codes: Record<Exclude<ChatProblem, "length">, string> = {
  stopped: "CANCELLED",
  failed: "PROTOCOL",
  cut: "NETWORK",
  offline: "NETWORK",
  busy: "QUOTA_EXHAUSTED",
  limit: "DAILY_LIMIT",
};

/** Canned answers that arrive bit by bit, like the real ones. */
export async function placeholderChat({
  messages,
  onText,
  signal,
}: ChatInput): Promise<BasaltResult<ChatReply>> {
  const outcome = outcomes.get().chat;
  const fail = (code: string): BasaltResult<never> => ({
    ok: false,
    error: { code, message: "Placeholder", retryable: true },
  });

  await wait(outcome === "waits" ? 60 * 60 * 1000 : THINK_MS, signal);
  if (signal?.aborted) return fail("CANCELLED");
  if (outcome === "offline" || outcome === "busy" || outcome === "limit" || outcome === "failed") {
    return fail(codes[outcome]);
  }

  const turn = messages.filter(({ role }) => role === "assistant").length;
  const answer = PLACEHOLDER_ANSWERS[turn % PLACEHOLDER_ANSWERS.length];
  const size = Math.ceil(answer.length / CHUNKS);
  for (let end = size; end < answer.length; end += size) {
    onText?.(answer.slice(0, end));
    await wait(CHUNK_MS, signal);
    if (signal?.aborted) return fail("CANCELLED");
    if (outcome === "cut" && end > answer.length / 2) return fail(codes.cut);
  }

  return {
    ok: true,
    data: {
      text: answer,
      model: "placeholder",
      finishReason: outcome === "length" ? "length" : "stop",
      usage: { inputTokens: 0, cachedTokens: 0, outputTokens: 0 },
    },
  };
}
