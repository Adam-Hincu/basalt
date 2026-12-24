import { authHeaders, readConfig } from "./config";
import { error, fail, fromUnknown, invalid, isBasaltError, ok } from "./error";
import { backoff, fromHttp, sleep } from "./http";
import type { BasaltError, BasaltResult } from "./types";

export type ChatMessage = {
  role: "user" | "assistant";
  text: string;
};

export type ChatInput = {
  /** The note's Markdown. Send the same text on every turn: a change makes Gemini reread it at full price. */
  note: string;
  /** The whole conversation, oldest first, ending with the new question. */
  messages: readonly ChatMessage[];
  onText?: (text: string) => void;
  /** Abort to stop the answer. The result is then a `CANCELLED` error. */
  signal?: AbortSignal;
};

export type ChatUsage = {
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
};

export type ChatReply = {
  text: string;
  model: string;
  /** "length" means the answer hit the size limit and is cut short. */
  finishReason: "stop" | "length";
  usage: ChatUsage;
};

type StreamResponse = {
  ok: boolean;
  status: number;
  body: ReadableStream<Uint8Array> | null;
  text: () => Promise<string>;
};

export type StreamFetch = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string; signal: AbortSignal },
) => Promise<StreamResponse>;

const ATTEMPTS = 3;
/** The server answers within 50 seconds, after trying two models. */
const RESPONSE_TIMEOUT_MS = 58_000;
/** The server sends a ping every 10 seconds. */
const IDLE_TIMEOUT_MS = 30_000;

export async function runChat(
  input: ChatInput,
  fetch: StreamFetch,
): Promise<BasaltResult<ChatReply>> {
  const config = await readConfig();
  if (!config.ok) {
    return config;
  }

  if (!input.note.trim()) {
    return invalid("note is required");
  }
  if (input.messages.at(-1)?.role !== "user" || !input.messages.at(-1)?.text.trim()) {
    return invalid("The last message must be a question from the user");
  }

  const request = {
    url: `${config.data.baseUrl}/api/chat`,
    headers: {
      ...authHeaders(config.data.token),
      Accept: "text/event-stream",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      note: input.note,
      // An answer stopped before its first word is empty, and the server rejects empty messages.
      messages: input.messages
        .filter((message) => message.text.trim())
        .map(({ role, text }) => ({ role, text })),
    }),
  };

  for (let attempt = 1; ; attempt += 1) {
    const result = await attemptChat(request, input, fetch);
    if (result.ok || !result.retry || attempt === ATTEMPTS) {
      return result.ok ? ok(result.data) : fail(result.error);
    }
    await sleep(backoff(attempt));
    if (input.signal?.aborted) {
      return fail(cancelled());
    }
  }
}

type Attempt = { ok: true; data: ChatReply } | { ok: false; error: BasaltError; retry: boolean };

async function attemptChat(
  request: { url: string; headers: Record<string, string>; body: string },
  input: ChatInput,
  fetch: StreamFetch,
): Promise<Attempt> {
  const { signal, onText } = input;
  const controller = new AbortController();
  const abort = () => controller.abort();
  let timedOut = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const setTimer = (ms: number) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, ms);
  };
  let text = "";

  if (signal?.aborted) {
    return { ok: false, error: cancelled(), retry: false };
  }
  signal?.addEventListener("abort", abort);

  try {
    setTimer(RESPONSE_TIMEOUT_MS);
    const response = await fetch(request.url, {
      method: "POST",
      headers: request.headers,
      body: request.body,
      signal: controller.signal,
    });

    if (!response.ok) {
      const failure = fromHttp(response.status, parseJson(await response.text()));
      // The server has already tried a second model, so asking again at once would not help.
      const retry = failure.retryable && failure.code !== "QUOTA_EXHAUSTED" && failure.code !== "CHAT_TIMEOUT";
      return { ok: false, error: failure, retry };
    }
    if (!response.body) {
      throw error("PROTOCOL", "Chat response had no body");
    }

    setTimer(IDLE_TIMEOUT_MS);
    const events = readEvents(response.body, () => setTimer(IDLE_TIMEOUT_MS));
    for await (const event of events) {
      if (signal?.aborted) {
        break;
      }
      const data = parseJson(event.data) as Record<string, unknown> | undefined;

      if (event.name === "delta" && typeof data?.text === "string") {
        text += data.text;
        onText?.(text);
      } else if (event.name === "error") {
        throw isBasaltError(data?.error) ? data.error : error("PROTOCOL", "Chat error was invalid");
      } else if (event.name === "done") {
        return { ok: true, data: { ...(data as Omit<ChatReply, "text">), text } };
      }
    }
    throw error("NETWORK", "The answer was cut off", true);
  } catch (cause) {
    if (signal?.aborted) {
      return { ok: false, error: cancelled(), retry: false };
    }
    if (timedOut) {
      return { ok: false, error: error("TIMEOUT", "Chat timed out", true), retry: false };
    }
    if (isBasaltError(cause)) {
      return { ok: false, error: cause, retry: false };
    }
    // Expo's fetch reports a lost connection as a plain Error, which `fromUnknown` calls INTERNAL.
    return {
      ok: false,
      error: { ...fromUnknown(cause, "Chat failed"), code: "NETWORK", retryable: true },
      retry: text === "",
    };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", abort);
    controller.abort();
  }
}

/** Reads server-sent events. Calls `onData` for every chunk, pings included. */
async function* readEvents(
  body: ReadableStream<Uint8Array>,
  onData: () => void,
): AsyncGenerator<{ name: string; data: string }> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return;
    }
    onData();
    buffer += decoder.decode(value, { stream: true });

    const blocks = buffer.split("\n\n");
    buffer = blocks.pop() ?? "";
    for (const block of blocks) {
      // Not a regular expression: "." and "$" stop at U+2028, which an answer may contain.
      const lines = block.split("\n");
      const name = lines.find((line) => line.startsWith("event: "))?.slice(7);
      const data = lines.find((line) => line.startsWith("data: "))?.slice(6);
      if (name && data) {
        yield { name, data };
      }
    }
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
}

function cancelled(): BasaltError {
  return error("CANCELLED", "Chat was stopped");
}
