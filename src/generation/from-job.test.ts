import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { PersistedJob } from "@/api/basalt-api/types";
import { problemFromError, stepFromJob } from "./from-job";

const job = (status: string, offset = 0) =>
  ({ status, byteSize: 200, upload: { offset } }) as unknown as PersistedJob;

describe("stepFromJob", () => {
  it("tells how far the upload is", () => {
    assert.deepEqual(stepFromJob(job("UPLOADING", 84), true), { step: "uploading", progress: 0.42 });
    assert.deepEqual(stepFromJob(job("UPLOADING", 84), false), { step: "offline", progress: 0.42 });
  });
  it("waits in the queue, then generates", () => {
    assert.deepEqual(stepFromJob(job("QUEUED"), true), { step: "queued" });
    assert.deepEqual(stepFromJob(job("RUNNING_PRIMARY"), true), { step: "generating" });
  });
});

describe("problemFromError", () => {
  it("names what can be done about it", () => {
    assert.equal(problemFromError({ code: "NETWORK" }), "offline");
    assert.equal(problemFromError({ code: "QUOTA_EXHAUSTED" }), "busy");
    assert.equal(problemFromError({ code: "UNSUPPORTED_MEDIA" }), "file");
    assert.equal(problemFromError({ code: "DAILY_LIMIT" }), "limit");
    assert.equal(problemFromError({ code: "SOMETHING_ELSE" }), "general");
  });
});
