import { accountStore, expireSession } from "@/account/account";
import { PLACEHOLDER_ACCOUNT } from "@/account/placeholder-source";
import { previewJobActivity } from "@/api/basalt-api/activity";
import type { JobActivityState } from "@/api/basalt-api/activity-state";
import { closeRecordSheet } from "@/api/record";
import {
  endRecordingActivity,
  previewRecordingActivity,
} from "@/api/record/live-activity";
import {
  previewRecordingSession,
  type RecordingSession,
} from "@/api/record/session";
import type { Generation } from "@/generation";
import { generationStore } from "@/generation/generation";
import {
  libraryStore,
  resetLibrary,
  type LibraryStatus,
} from "@/library/library";
import {
  noteContentStore,
  type NoteContent,
} from "@/note-content/note-content";
import type { ChatProblem } from "@/pages/chat/chat-problem";
import {
  conversationStore,
  type ExchangeState,
} from "@/pages/chat/conversation";
import { PLACEHOLDER_CONVERSATIONS } from "@/pages/chat/placeholder-conversations";
import { everythingWorks, outcomes, type Outcomes } from "@/placeholder/outcomes";
import { router } from "expo-router";

import states from "./states.json";

export type PreviewName = keyof typeof states;

export const previewNames = Object.keys(states) as PreviewName[];

export const isPreviewName = (name: unknown): name is PreviewName =>
  typeof name === "string" && Object.hasOwn(states, name);

const itemsOf = (kind: "note" | "recording") =>
  libraryStore
    .get()
    .items.filter((item) => item.kind === kind && !item.trashed);

function open(id: string | null) {
  libraryStore.set({ ...libraryStore.get(), activeId: id });
}

const outcome = (next: Partial<Outcomes>) =>
  outcomes.set({ ...everythingWorks, ...next });

function record(session: Partial<RecordingSession>) {
  previewRecordingSession({ source: "header", ...session });
}

function generation(state: Generation) {
  const [item] = itemsOf("recording");
  if (!item) return;
  generationStore.set({ [item.id]: state });
  open(item.id);
}

function audio(audio: Outcomes["audio"]) {
  outcome({ audio });
  open(itemsOf("recording")[0]?.id ?? null);
}

/** On either side of the newest note. */
function note(side: "note" | "chat", content: NoteContent) {
  const [item] = itemsOf("note");
  if (!item) return;
  noteContentStore.set({ [item.id]: content });
  conversationStore.set({});
  open(item.id);
  if (side === "note") router.navigate("/note");
}

/** The sample question, with its answer cut to a share of it. */
function chat(share: number, state: ExchangeState) {
  const [item] = itemsOf("note");
  const [exchange] = PLACEHOLDER_CONVERSATIONS[item?.id ?? ""] ?? [];
  if (!item || !exchange) return;
  const response = exchange.response.slice(
    0,
    Math.round(exchange.response.length * share),
  );
  conversationStore.set({ [item.id]: [{ ...exchange, response, state }] });
  open(item.id);
}

const chatProblem = (problem: ChatProblem, share = 0) =>
  chat(share, { step: "problem", problem });

function library(status: LibraryStatus, empty = false) {
  libraryStore.set(
    empty
      ? { status, items: [], activeId: null }
      : { ...libraryStore.get(), status },
  );
}

const activity = (state: JobActivityState) => () => previewJobActivity(state);

/** How to get to each of them. `states.json` says which a screenshot is enough for. */
const previews: Record<PreviewName, () => void> = {
  "record-intro": () => record({ phase: "intro" }),
  "record-starting": () => record({ phase: "starting" }),
  "record-interrupted": () =>
    record({ phase: "recording", paused: true, interrupted: true, seconds: 83 }),
  "record-denied": () => record({ phase: "denied" }),
  "record-failed": () => record({ phase: "failed" }),
  "record-broken": () => record({ phase: "broken", seconds: 754 }),

  "generation-queued": () => generation({ step: "queued" }),
  "generation-uploading": () => generation({ step: "uploading", progress: 0.42 }),
  "generation-generating": () => generation({ step: "generating" }),
  "generation-slow": () => generation({ step: "slow" }),
  "generation-in-line": () =>
    generation({ step: "inLine", behindId: itemsOf("recording")[1]?.id ?? "" }),
  "generation-offline": () => generation({ step: "offline", progress: 0.42 }),
  "generation-failed": () => generation({ step: "failed", problem: "general" }),
  "generation-failed-offline": () =>
    generation({ step: "failed", problem: "offline" }),
  "generation-failed-busy": () => generation({ step: "failed", problem: "busy" }),
  "generation-failed-no-speech": () =>
    generation({ step: "failed", problem: "noSpeech" }),
  "generation-failed-file": () => generation({ step: "failed", problem: "file" }),
  "generation-goes-wrong": () => outcome({ generation: "general" }),

  "audio-loading": () => audio("waits"),
  "audio-failed": () => audio("fails"),
  "audio-missing": () => audio("missing"),

  "note-loading": () => note("note", { status: "loading" }),
  "note-failed": () => note("note", { status: "failed" }),
  "note-empty": () => note("note", { status: "ready", markdown: "" }),
  "chat-empty": () => note("chat", { status: "ready", markdown: "Notes" }),
  "chat-note-loading": () => note("chat", { status: "loading" }),
  "chat-note-failed": () => note("chat", { status: "failed" }),

  "chat-thinking": () => chat(0, { step: "waiting", since: Date.now() }),
  "chat-thinking-long": () =>
    chat(0, { step: "waiting", since: Date.now() - 20_000 }),
  "chat-answering": () => chat(0.5, { step: "answering" }),
  "chat-stopped": () => chatProblem("stopped", 0.5),
  "chat-failed": () => chatProblem("failed"),
  "chat-cut": () => chatProblem("cut", 0.5),
  "chat-offline": () => chatProblem("offline"),
  "chat-busy": () => chatProblem("busy"),
  "chat-length": () => chatProblem("length", 1),

  "library-loading": () => library("loading", true),
  "library-failed": () => library("failed", true),
  "library-empty": () => library("ready", true),
  "library-offline": () => library("offline"),
  "library-badges": () => {
    const [first, second, third] = itemsOf("recording");
    if (!first || !second || !third) return;
    generationStore.set({
      [first.id]: { step: "generating" },
      [second.id]: { step: "inLine", behindId: first.id },
      [third.id]: { step: "failed", problem: "general" },
    });
  },
  "library-changes-fail": () => outcome({ library: "fails" }),

  "sign-in-waits": () => outcome({ signIn: "waits" }),
  "sign-in-fails": () => outcome({ signIn: "fails" }),
  "session-expired": expireSession,

  "activity-recording": () => void previewRecordingActivity(83, false),
  "activity-recording-paused": () => void previewRecordingActivity(83, true),
  "activity-recording-long": () => void previewRecordingActivity(4354, false),
  "activity-queue": activity({ step: "queue" }),
  "activity-upload": activity({ step: "upload", progress: 0.42 }),
  "activity-generate": activity({ step: "generate", progress: 0.62 }),
  "activity-offline": activity({ step: "offline" }),
  "activity-done": activity({ step: "done", name: "Morning recording" }),
  "activity-failed": activity({ step: "failed" }),
};

/** Everything as it is when the app starts. */
export function resetPreviews() {
  closeRecordSheet();
  endRecordingActivity();
  outcomes.set(everythingWorks);
  accountStore.set({ status: "signedOut" });
  resetLibrary();
  noteContentStore.set({});
  generationStore.set({});
  conversationStore.set(PLACEHOLDER_CONVERSATIONS);
  previewJobActivity(null);
}

export function showPreview(name: PreviewName) {
  resetPreviews();
  previews[name]();
}

export function signInForPreview() {
  accountStore.set({ status: "signedIn", account: PLACEHOLDER_ACCOUNT });
}
