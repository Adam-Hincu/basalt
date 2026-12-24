import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readNotes } from "./read-notes";

describe("readNotes", () => {
  it("takes out the title and the summary, in any language", () => {
    assert.deepEqual(
      readNotes("# Titlu\nLansarea\n\n# Rezumat\nPe **10 martie**.\n\n# Transcriere\nX\n\n# Lacune\nNiciuna."),
      { title: "Lansarea", description: "Pe 10 martie.", content: "# Transcriere\nX\n\n# Lacune\nNiciuna." },
    );
  });
  it("keeps a summary that is more than a paragraph", () => {
    const notes = readNotes("# Title\nA\n\n# Summary\n- one\n- two\n\n# Transcript\nX");
    assert.equal(notes.title, "A");
    assert.equal(notes.description, "one");
    assert.match(notes.content, /^# Summary/);
  });
  it("leaves notes of another shape whole", () => {
    const text = "## Summary\n\nShort and **clear**.\n\n## Next\n\n- [ ] Call";
    const notes = readNotes(text);
    assert.equal(notes.content, text);
    assert.equal(notes.description, "Short and clear.");
    assert.equal(notes.title, undefined);
  });
  it("copes with nothing", () => {
    assert.deepEqual(readNotes("  "), { description: "", content: "" });
  });
});
