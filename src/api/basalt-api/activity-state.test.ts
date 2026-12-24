import assert from "node:assert/strict";
import { it } from "node:test";
import { activityState } from "./activity-state";
import type { JobStatus } from "./types";

const at = (status: JobStatus, online = true) =>
  activityState({ status, byteSize: 100, upload: { offset: 42 } as never, title: "Walk" }, online);

it("follows a job to its end", () => {
  assert.deepEqual(at("UPLOADING"), { step: "upload", progress: 0.42 });
  assert.deepEqual(at("QUEUED"), { step: "queue" });
  assert.deepEqual(at("RUNNING_PRIMARY"), { step: "generate", progress: 0.75 });
  assert.deepEqual(at("SUCCEEDED"), { step: "done", name: "Walk" });
  assert.deepEqual(at("FAILED"), { step: "failed" });
});

it("waits for the connection only while there is something left to do", () => {
  assert.deepEqual(at("UPLOADING", false), { step: "offline" });
  assert.deepEqual(at("SUCCEEDED", false), { step: "done", name: "Walk" });
});
