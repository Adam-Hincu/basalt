import { read as readFile, stat } from "@/api/files";

import { fail, invalid, ok } from "./error";
import { attachTimeout, request, sleep } from "./http";
import { log, preview, safeUrl } from "./log";
import { isTerminal, parseJob, parseUploaded } from "./parse";
import type { AudioInput, InputOptions, Job, ServerResult } from "./types";
import { AUDIO_MIME_TYPES } from "./types";

const UPLOAD_TIMEOUT_MS = 180_000;

export async function input(audio: AudioInput, options: InputOptions = {}): Promise<ServerResult<Job>> {
  const resolved = await resolveAudio(audio);
  if (!resolved.ok) {
    return resolved;
  }

  const key = options.idempotencyKey ?? createIdempotencyKey();
  log("info", "input", {
    data: { mimeType: resolved.data.mimeType, byteSize: resolved.data.bytes.byteLength, idempotencyKey: key },
  });

  const created = await request({
    method: "POST",
    path: "/v1/jobs",
    auth: true,
    body: { byteSize: resolved.data.bytes.byteLength, mimeType: resolved.data.mimeType },
    headers: { "idempotency-key": key },
    signal: options.signal,
    parse: parseJob,
  });
  if (!created.ok) {
    return created;
  }

  const ready = await waitForUpload(created.data, options.signal);
  if (!ready.ok) {
    return ready;
  }
  if (ready.data.status !== "awaiting_upload") {
    return finish(ready.data);
  }

  const uploaded = await upload(ready.data, resolved.data.bytes, options.signal);
  if (!uploaded.ok) {
    return uploaded;
  }

  const marked = await request({
    method: "POST",
    path: `/v1/jobs/${ready.data.id}/uploaded`,
    auth: true,
    body: uploaded.data,
    signal: options.signal,
    parse: parseJob,
  });
  if (!marked.ok) {
    return marked;
  }

  log("info", "input", {
    jobId: marked.data.id,
    status: marked.data.status,
    message: "audio accepted",
  });
  return marked;
}

async function resolveAudio(
  audio: AudioInput,
): Promise<ServerResult<{ bytes: Uint8Array; mimeType: string }>> {
  const mimeType = audio.mimeType.trim().toLowerCase();
  if (!(AUDIO_MIME_TYPES as readonly string[]).includes(mimeType)) {
    return invalid(
      `mimeType "${mimeType}" is not accepted. Accepted: ${AUDIO_MIME_TYPES.join(", ")}.`,
      audio.mimeType,
    );
  }

  if (audio.bytes && audio.bytes.byteLength > 0) {
    return ok({ bytes: audio.bytes, mimeType });
  }

  if (!audio.uri?.trim()) {
    return invalid("Audio input needs bytes or a file uri.");
  }

  const info = await stat({ target: { uri: audio.uri } });
  if (!info.ok) {
    return fail({ code: "invalid-input", message: info.error.message, details: info.error });
  }
  if (info.data.kind !== "file") {
    return invalid(`Audio uri is not a file: '${audio.uri}'`);
  }

  const file = await readFile({ target: { uri: audio.uri }, encoding: "bytes" });
  if (!file.ok) {
    return fail({ code: "invalid-input", message: file.error.message, details: file.error });
  }
  if (file.data.encoding !== "bytes" || file.data.bytes.byteLength < 1) {
    return invalid(`Audio file is empty: '${audio.uri}'`);
  }

  return ok({ bytes: file.data.bytes, mimeType });
}

async function waitForUpload(job: Job, signal?: AbortSignal): Promise<ServerResult<Job>> {
  let current = job;
  while (current.status === "queued") {
    log("info", "job", {
      jobId: current.id,
      status: current.status,
      message: current.queue?.reason,
      data: { pollAfterMs: current.pollAfterMs },
    });
    if (current.pollAfterMs <= 0) {
      return fail({
        code: "http",
        message: `Job ${current.id} is queued but pollAfterMs is ${current.pollAfterMs}.`,
        jobId: current.id,
      });
    }
    const waited = await sleep(current.pollAfterMs, signal);
    if (!waited.ok) {
      return waited;
    }
    const next = await request({
      method: "GET",
      path: `/v1/jobs/${current.id}`,
      auth: true,
      signal,
      parse: parseJob,
    });
    if (!next.ok) {
      return next;
    }
    current = next.data;
  }
  return ok(current);
}

async function upload(
  job: Job,
  bytes: Uint8Array,
  signal?: AbortSignal,
): Promise<ServerResult<{ name: string; uri?: string }>> {
  const url = job.upload?.url;
  if (!url) {
    return fail({
      code: "upload",
      message: `Job ${job.id} is awaiting upload but has no upload URL.`,
      jobId: job.id,
      details: job.upload,
    });
  }

  log("info", "upload→", {
    jobId: job.id,
    path: safeUrl(url),
    data: { bytes: bytes.byteLength, expiresAt: job.upload?.expiresAt },
  });

  const started = Date.now();
  const timeout = attachTimeout(signal, UPLOAD_TIMEOUT_MS);
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        ...job.upload?.headers,
        "Content-Length": String(bytes.byteLength),
      },
      body: toArrayBuffer(bytes),
      signal: timeout.signal,
    });
    const text = await response.text();
    const ms = Date.now() - started;

    let body: unknown = {};
    if (text.trim()) {
      try {
        body = JSON.parse(text) as unknown;
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        log("error", "upload←", {
          jobId: job.id,
          status: response.status,
          ms,
          message: `invalid JSON: ${message}`,
        });
        return fail({
          code: "upload",
          message: `Gemini upload returned ${response.status} with a non-JSON body: ${message}. Body: ${preview(text)}`,
          status: response.status,
          jobId: job.id,
          details: text,
        });
      }
    }

    if (!response.ok) {
      log("error", "upload←", {
        jobId: job.id,
        status: response.status,
        ms,
        message: preview(body),
      });
      return fail({
        code: "upload",
        message: `Gemini upload failed with ${response.status}. Body: ${preview(body)}`,
        status: response.status,
        jobId: job.id,
        details: body,
      });
    }

    const file = parseUploaded(body);
    if (!file.ok) {
      file.error.jobId = job.id;
      file.error.status = response.status;
      log("error", "upload←", { jobId: job.id, status: response.status, ms, message: file.error.message });
      return file;
    }

    log("info", "upload←", {
      jobId: job.id,
      status: response.status,
      ms,
      data: { name: file.data.name, uri: file.data.uri },
    });
    return file;
  } catch (cause) {
    const ms = Date.now() - started;
    if (signal?.aborted) {
      log("warn", "upload←", { jobId: job.id, ms, message: "aborted" });
      return fail({ code: "aborted", message: "Upload was cancelled.", jobId: job.id });
    }
    if (timeout.signal.aborted) {
      log("warn", "upload←", { jobId: job.id, ms, message: "timeout" });
      return fail({
        code: "timeout",
        message: `Gemini upload timed out after ${UPLOAD_TIMEOUT_MS}ms.`,
        jobId: job.id,
      });
    }
    log("error", "upload←", { jobId: job.id, ms, message: String(cause) });
    return fail({
      code: "upload",
      message: `Gemini upload failed: ${cause instanceof Error ? cause.message : String(cause)}`,
      jobId: job.id,
      cause,
    });
  } finally {
    timeout.dispose();
  }
}

function finish(job: Job): ServerResult<Job> {
  if (job.status === "failed") {
    return fail({
      code: "job-failed",
      message: job.error?.message ?? `Job ${job.id} failed before upload.`,
      jobId: job.id,
      serverCode: job.error?.code,
      details: job.error,
    });
  }
  if (job.status === "cancelled") {
    return fail({
      code: "cancelled",
      message: job.error?.message ?? `Job ${job.id} was cancelled.`,
      jobId: job.id,
      serverCode: job.error?.code,
    });
  }
  if (isTerminal(job.status) || job.status === "uploaded" || job.status === "processing") {
    log("info", "input", { jobId: job.id, status: job.status, message: "already accepted" });
    return ok(job);
  }
  return fail({
    code: "http",
    message: `Job ${job.id} is ${job.status} and cannot accept an upload.`,
    jobId: job.id,
    details: job,
  });
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function createIdempotencyKey(): string {
  const bytes = new Uint8Array(8);
  globalThis.crypto.getRandomValues(bytes);
  const rand = Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
  return `in-${Date.now()}-${rand}`;
}
