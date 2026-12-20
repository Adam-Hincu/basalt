import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { parseResult, stripInline } from "./result";
import { createNotesStore } from "./store";
import type { Note, NotesStorage } from "./types";

function memoryStorage() {
  const metas = new Map<string, Note>();
  const markdown = new Map<string, string>();
  const removed: string[] = [];
  const storage: NotesStorage = {
    listIds: () => [...metas.keys()],
    readMeta: (id) => JSON.parse(JSON.stringify(metas.get(id) ?? null)),
    writeMeta: (note) => void metas.set(note.id, JSON.parse(JSON.stringify(note))),
    readMarkdown: (id) => markdown.get(id) ?? null,
    writeMarkdown: (id, value) => void markdown.set(id, value),
    adoptAudio: () => 1234,
    audioUri: (id, name) => `file:///notes/${id}/${name}`,
    remove: (id) => {
      metas.delete(id);
      markdown.delete(id);
      removed.push(id);
    },
  };
  return { storage, metas, markdown, removed };
}

function setup(start = "2026-12-20T10:00:00.000Z") {
  let clock = new Date(start).getTime();
  let counter = 0;
  const mem = memoryStorage();
  const store = createNotesStore(mem.storage, {
    now: () => new Date(clock),
    newId: () => `id-${++counter}`,
  });
  return { store, mem, tick: (ms: number) => (clock += ms) };
}

const RESULT = `# Title
Quarterly **planning** sync

# Summary
The team agreed to ship the beta in March.
Budget stays flat.

# Transcript
[00:00:01] Speaker 1: Hello.

# Key Points
- Beta in March
`;

describe("parseResult", () => {
  it("takes the title and summary from the first two H1 sections", () => {
    const parsed = parseResult(RESULT);
    assert.equal(parsed.title, "Quarterly planning sync");
    assert.equal(parsed.summary, "The team agreed to ship the beta in March. Budget stays flat.");
    assert.ok(parsed.body.startsWith("# Summary"));
    assert.ok(!parsed.body.includes("# Title"));
    assert.ok(parsed.body.includes("# Key Points"));
  });

  it("moves the transcript after the other sections", () => {
    const body = parseResult(RESULT).body;
    assert.ok(body.indexOf("# Key Points") < body.indexOf("# Transcript"));
    assert.ok(body.trimEnd().endsWith("Hello."));
  });

  it("works when headings are in another language", () => {
    const parsed = parseResult("# Titlu\nȘedință\n\n# Rezumat\nNe-am înțeles.\n\n# Transcriere\nText");
    assert.equal(parsed.title, "Ședință");
    assert.equal(parsed.summary, "Ne-am înțeles.");
  });

  it("ignores # lines inside code fences", () => {
    const parsed = parseResult("# Title\nA\n\n# Summary\n```\n# not a heading\n```\nReal summary\n");
    assert.equal(parsed.title, "A");
    assert.equal(parsed.body.includes("# not a heading"), true);
  });

  it("handles text with no headings", () => {
    const parsed = parseResult("Just a line\nAnd more text");
    assert.equal(parsed.title, "Just a line");
    assert.equal(parsed.summary, "And more text");
  });

  it("clips very long titles on a word boundary", () => {
    const parsed = parseResult(`# Title\n${"word ".repeat(80)}\n# Summary\nx`);
    assert.ok(parsed.title.length <= 120);
    assert.ok(parsed.title.endsWith("…"));
  });

  it("handles empty input", () => {
    assert.deepEqual(parseResult(""), { title: "", summary: "", body: "" });
  });

  it("strips inline markdown", () => {
    assert.equal(stripInline("**a** _b_ `c` [d](e) ~~f~~"), "a b c d f");
  });
});

describe("notes store", () => {
  it("creates drafts and persists them", () => {
    const { store, mem } = setup();
    const note = store.createDraft({ sourceUri: "file:///tmp/a.m4a", durationMs: 1500.4, mimeType: "audio/mp4", fileName: "audio.m4a", title: "Morning" });
    assert.equal(note.kind, "draft");
    assert.equal(note.byteSize, 1234);
    assert.equal(note.durationMs, 1500);
    assert.equal(mem.metas.get(note.id)?.title, "Morning");
    assert.equal(store.getSnapshot().length, 1);
  });

  it("loads existing notes and skips corrupt ones", () => {
    const { storage, metas } = memoryStorage();
    metas.set("good", { id: "good", kind: "note", title: "A", description: "", createdAt: "2026-01-01T00:00:00Z", updatedAt: "2026-01-01T00:00:00Z", durationMs: 1, audioFile: "audio.m4a", mimeType: "audio/mp4", byteSize: 1, pinned: true });
    metas.set("bad", { id: "other" } as unknown as Note);
    const store = createNotesStore(storage);
    assert.deepEqual(store.getSnapshot().map((n) => n.id), ["good"]);
    assert.equal(store.get("good")?.pinned, true);
  });

  it("sorts newest first and keeps the snapshot stable between changes", () => {
    const { store, tick } = setup();
    const a = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a" });
    tick(1000);
    const b = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a" });
    const first = store.getSnapshot();
    assert.deepEqual(first.map((n) => n.id), [b.id, a.id]);
    assert.equal(store.getSnapshot(), first);
    store.setPinned(a.id, true);
    assert.notEqual(store.getSnapshot(), first);
  });

  it("notifies subscribers and unsubscribes", () => {
    const { store } = setup();
    let calls = 0;
    const off = store.subscribe(() => calls++);
    const note = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a" });
    store.setPinned(note.id, true);
    store.setPinned(note.id, true);
    off();
    store.setPinned(note.id, false);
    assert.equal(calls, 2);
  });

  it("trashes, recovers and unpins", () => {
    const { store } = setup();
    const note = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a" });
    store.setPinned(note.id, true);
    store.setGeneration(note.id, { state: "running", startedAt: "now" });
    store.trash(note.id);
    const trashed = store.get(note.id)!;
    assert.ok(trashed.trashedAt);
    assert.equal(trashed.pinned, false);
    assert.equal(trashed.generation, undefined);
    assert.equal(store.setPinned(note.id, true)?.pinned, false);
    store.recover(note.id);
    assert.equal(store.get(note.id)?.trashedAt, undefined);
  });

  it("deletes forever, empties trash, and purges expired trash", () => {
    const { store, mem, tick } = setup();
    const ids = [0, 1, 2].map(() => store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a" }).id);
    store.trash(ids[0]);
    tick(31 * 86_400_000);
    store.trash(ids[1]);
    store.purgeExpired();
    assert.deepEqual(mem.removed, [ids[0]]);
    store.emptyTrash();
    assert.deepEqual(mem.removed, [ids[0], ids[1]]);
    store.deleteForever(ids[2]);
    assert.equal(store.getSnapshot().length, 0);
  });

  it("applies a generated result and clears the generation state", () => {
    const { store, mem } = setup();
    const note = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a", title: "Recording" });
    store.setGeneration(note.id, { state: "running", startedAt: "now" });
    const done = store.applyResult(note.id, { text: RESULT, model: "m" })!;
    assert.equal(done.kind, "note");
    assert.equal(done.title, "Quarterly planning sync");
    assert.equal(done.generation, undefined);
    assert.equal(done.model, "m");
    assert.ok(mem.markdown.get(note.id)?.startsWith("# Summary"));
    assert.equal(store.readMarkdown(note.id), mem.markdown.get(note.id));
  });

  it("keeps the old title when the result has none and ignores unknown ids", () => {
    const { store } = setup();
    const note = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a", title: "Keep" });
    assert.equal(store.applyResult(note.id, { text: "" })?.title, "Keep");
    assert.equal(store.applyResult("missing", { text: RESULT }), null);
  });

  it("renames, ignoring blank titles", () => {
    const { store } = setup();
    const note = store.createDraft({ sourceUri: "x", durationMs: 1, mimeType: "audio/mp4", fileName: "audio.m4a", title: "A" });
    assert.equal(store.rename(note.id, "  "), null);
    assert.equal(store.rename(note.id, " B ")?.title, "B");
  });
});
