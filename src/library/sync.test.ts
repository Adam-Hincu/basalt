import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyChange, mergeItems, queueChange, type Pending } from "./sync";
import type { LibraryChange, LibraryItem } from "./types";

const item = (id: string, change: Partial<LibraryItem> = {}): LibraryItem => ({
  id,
  kind: "recording",
  title: id,
  description: "",
  date: "2026-01-01T00:00:00.000Z",
  audioDurationMs: 1,
  pinned: false,
  trashed: false,
  ...change,
});

function after(changes: LibraryChange[], start: LibraryItem[] = [item("a")], pending: Pending = {}) {
  let items: readonly LibraryItem[] = start;
  for (const change of changes) {
    pending = queueChange(pending, items, change);
    items = applyChange(items, change);
  }
  return { items, pending };
}

const generated = {
  type: "generated",
  id: "a",
  title: "T",
  description: "D",
  generatedAt: "2026-01-02T00:00:00.000Z",
} as const;

describe("queueChange", () => {
  it("sends only what changed", () => {
    const { pending } = after([
      { type: "pin", id: "a", pinned: true },
      { type: "rename", id: "a", title: "B" },
    ]);
    assert.deepEqual(pending, { a: { type: "update", fields: ["pinned", "title"] } });
  });
  it("sends a new item whole, and again if it changed on the way", () => {
    const added = after([{ type: "add", id: "n", item: item("n") }]);
    const renamed = queueChange(added.pending, added.items, { type: "rename", id: "n", title: "x" });
    assert.deepEqual(renamed.n, { type: "add" });
    assert.notEqual(renamed.n, added.pending.n);
  });
  it("deletes whatever else was waiting", () => {
    const { items, pending } = after(
      [{ type: "rename", id: "a", title: "B" }, { type: "trash", id: "a" }, { type: "emptyTrash" }],
      [item("a"), item("b")],
    );
    assert.deepEqual(pending, { a: { type: "delete" } });
    assert.deepEqual(items.map(({ id }) => id), ["b"]);
  });
});

describe("mergeItems", () => {
  it("takes the server's, and keeps where the audio is", () => {
    const { items } = mergeItems([item("a", { audioUri: "file" })], [item("a", { title: "New" })], {});
    assert.equal(items[0].title, "New");
    assert.equal(items[0].audioUri, "file");
  });
  it("keeps what the server does not know yet, field by field", () => {
    const { items, pending } = after([generated, { type: "pin", id: "a", pinned: true }]);
    const [merged] = mergeItems(items, [item("a", { trashed: true })], pending).items;
    assert.equal(merged.kind, "note");
    assert.equal(merged.generatedAt, generated.generatedAt);
    assert.equal(merged.pinned, true);
    assert.equal(merged.trashed, true);
  });
  it("does not lose a recording that was never sent", () => {
    const { items, removed } = mergeItems([item("n"), item("gone")], [], { n: { type: "add" } });
    assert.deepEqual(items.map(({ id }) => id), ["n"]);
    assert.deepEqual(removed.map(({ id }) => id), ["gone"]);
  });
  it("does not bring back what was deleted here", () => {
    assert.deepEqual(mergeItems([], [item("a")], { a: { type: "delete" } }).items, []);
  });
});
