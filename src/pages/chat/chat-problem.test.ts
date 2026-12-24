import assert from "node:assert/strict";
import { it } from "node:test";
import { problemFromError } from "./chat-problem";

it("tells a broken connection by whether the answer had begun", () => {
  assert.equal(problemFromError({ code: "NETWORK" }, false), "offline");
  assert.equal(problemFromError({ code: "NETWORK" }, true), "cut");
});

it("knows a stop and a busy server at any time", () => {
  for (const began of [false, true]) {
    assert.equal(problemFromError({ code: "CANCELLED" }, began), "stopped");
    assert.equal(problemFromError({ code: "HTTP_503" }, began), "busy");
  }
  assert.equal(problemFromError({ code: "PROTOCOL" }, false), "failed");
});
