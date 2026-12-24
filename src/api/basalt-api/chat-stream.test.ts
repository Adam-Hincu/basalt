import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it, mock } from "node:test";
import { setTokenSource } from "./config";
import { runChat, type ChatInput, type StreamFetch } from "./chat-stream";

const DONE = {
  model: "m",
  finishReason: "stop",
  usage: { inputTokens: 9, cachedTokens: 5, outputTokens: 2 },
};
const event = (name: string, data: unknown) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`;
const delta = (text: string) => event("delta", { text });
const failed = (code: string, retryable: boolean) => ({ error: { code, message: "x", retryable } });

type Reply = (signal: AbortSignal) => Response | Promise<Response>;
let bodies: { note: string; messages: { role: string; text: string }[] }[] = [];
let texts: string[] = [];

beforeEach(() => {
  process.env.EXPO_PUBLIC_BASALT_BASE_URL = "https://basalt.test/";
  setTokenSource(async () => ({ ok: true, data: "token" }));
  bodies = [];
  texts = [];
});

afterEach(() => mock.timers.reset());

/** "hang" never ends; "drop" breaks the connection. `size` splits the bytes. */
function stream(text: string, end: "close" | "hang" | "drop" = "close", size = 1_000): Reply {
  return (signal) =>
    new Response(
      new ReadableStream({
        start(controller) {
          signal.addEventListener("abort", () => {
            try {
              controller.error(new Error("aborted"));
            } catch {}
          });
          const bytes = new TextEncoder().encode(text);
          for (let i = 0; i < bytes.length; i += size) controller.enqueue(bytes.slice(i, i + size));
          if (end === "close") controller.close();
          if (end === "drop") setImmediate(() => controller.error(new Error("connection lost")));
        },
      }),
    );
}

function ask(replies: Reply[], input: Partial<ChatInput> = {}) {
  const fetch: StreamFetch = async (url, init) => {
    assert.equal(url, "https://basalt.test/api/chat");
    bodies.push(JSON.parse(init.body));
    const reply = replies.shift();
    assert.ok(reply, "unexpected request");
    return reply(init.signal);
  };
  return runChat(
    {
      note: "Note",
      messages: [{ role: "user", text: "Q?" }],
      onText: (text) => texts.push(text),
      ...input,
    },
    fetch,
  );
}

async function code(result: ReturnType<typeof ask>) {
  const value = await result;
  assert.ok(!value.ok);
  return value.error.code;
}

const settle = async () => {
  for (let i = 0; i < 20; i += 1) await new Promise((resolve) => setImmediate(resolve));
};

describe("chat", () => {
  it("gives the text so far, then the reply, however the bytes are split", async () => {
    const source = `: ping\n\n${delta("Ană 🎉")}: ping\n\n${delta(" a\u2028b\n\nc")}${event("done", DONE)}`;
    for (let size = 1; size < 60; size += 1) {
      texts = [];
      const result = await ask([stream(source, "close", size)]);
      assert.deepEqual(texts, ["Ană 🎉", "Ană 🎉 a\u2028b\n\nc"]);
      assert.deepEqual(result, { ok: true, data: { ...DONE, text: "Ană 🎉 a\u2028b\n\nc" } });
    }
  });

  it("leaves out empty messages and extra fields", async () => {
    const messages = [
      { role: "user", text: "A", id: "1" },
      { role: "assistant", text: "" },
      { role: "user", text: "B" },
    ] as ChatInput["messages"];
    await ask([stream(event("done", DONE))], { messages });
    assert.deepEqual(bodies[0].messages, [
      { role: "user", text: "A" },
      { role: "user", text: "B" },
    ]);
  });

  it("refuses bad input, and anyone signed out, without a request", async () => {
    assert.equal(await code(ask([], { note: " " })), "INVALID_INPUT");
    assert.equal(await code(ask([], { messages: [] })), "INVALID_INPUT");
    assert.equal(await code(ask([], { messages: [{ role: "user", text: " " }] })), "INVALID_INPUT");
    assert.equal(await code(ask([], { messages: [{ role: "assistant", text: "x" }] })), "INVALID_INPUT");
    setTokenSource(async () => ({
      ok: false,
      error: { code: "UNAUTHORIZED", message: "x", retryable: false },
    }));
    assert.equal(await code(ask([])), "UNAUTHORIZED");
    assert.equal(bodies.length, 0);
  });

  it("tries again after a lost connection or a server error, before any text", async () => {
    const result = await ask([
      () => Promise.reject(new Error("offline")),
      () => new Response("<html>Bad gateway</html>", { status: 502 }),
      stream(delta("Hi") + event("done", DONE)),
    ]);
    assert.ok(result.ok);
    assert.equal(bodies.length, 3);
    assert.deepEqual(bodies[0], bodies[2]);
  });

  it("stops after three tries", async () => {
    const offline: Reply = () => Promise.reject(new Error("offline"));
    assert.equal(await code(ask([offline, offline, offline])), "NETWORK");
    assert.equal(bodies.length, 3);
  });

  for (const [status, name, retryable] of [
    [429, "QUOTA_EXHAUSTED", true],
    [504, "CHAT_TIMEOUT", true],
    [413, "NOTE_TOO_LONG", false],
    [401, "UNAUTHORIZED", false],
  ] as const) {
    it(`passes on ${name} without trying again`, async () => {
      const result = await ask([() => Response.json(failed(name, retryable), { status })]);
      assert.ok(!result.ok);
      assert.deepEqual([result.error.code, result.error.retryable], [name, retryable]);
    });
  }

  it("never asks again once text has arrived", async () => {
    assert.equal(await code(ask([stream(delta("Par"), "drop")])), "NETWORK");
    assert.equal(await code(ask([stream(delta("Par"))])), "NETWORK");
    assert.equal(await code(ask([stream(delta("Par") + event("error", failed("CHAT_BLOCKED", false)))])), "CHAT_BLOCKED");
    assert.deepEqual(texts, ["Par", "Par", "Par"]);
  });

  it("can be stopped before, while waiting, between tries, and mid-answer", async () => {
    const before = AbortSignal.abort();
    assert.equal(await code(ask([], { signal: before })), "CANCELLED");

    const waiting = new AbortController();
    const hang: Reply = (signal) =>
      new Promise((_, reject) => signal.addEventListener("abort", () => reject(new Error("canceled"))));
    const first = code(ask([hang], { signal: waiting.signal }));
    waiting.abort();
    assert.equal(await first, "CANCELLED");

    const between = new AbortController();
    const offline: Reply = () => Promise.reject(new Error("offline"));
    const second = code(ask([offline], { signal: between.signal }));
    await settle();
    between.abort();
    assert.equal(await second, "CANCELLED");

    const middle = new AbortController();
    const third = ask([stream(delta("Par") + delta("tial") + event("done", DONE), "hang")], {
      signal: middle.signal,
      onText: (text) => {
        texts.push(text);
        middle.abort();
      },
    });
    assert.equal(await code(third), "CANCELLED");
    assert.deepEqual(texts, ["Par"]);
  });

  it("times out when the server goes quiet, but not while it pings", async () => {
    mock.timers.enable({ apis: ["setTimeout"] });
    let push = (_text: string) => {};
    const result = code(
      ask([
        (signal) =>
          new Response(
            new ReadableStream({
              start(controller) {
                push = (text) => controller.enqueue(new TextEncoder().encode(text));
                signal.addEventListener("abort", () => controller.error(new Error("aborted")));
              },
            }),
          ),
      ]),
    );
    await settle();
    for (let i = 0; i < 5; i += 1) {
      mock.timers.tick(20_000);
      push(": ping\n\n");
      await settle();
    }
    mock.timers.tick(30_000);
    assert.equal(await result, "TIMEOUT");
  });
});
