import { fail, ok } from "./error";
import { request, sleep } from "./http";
import { log } from "./log";
import { isTerminal, parseJob, parseJobId } from "./parse";
import type { Job, Notes, OutputOptions, ServerResult } from "./types";

export async function read(jobId: string, signal?: AbortSignal): Promise<ServerResult<Job>> {
  const id = parseJobId(jobId);
  if (!id.ok) {
    return id;
  }
  return request({
    method: "GET",
    path: `/v1/jobs/${id.data}`,
    auth: true,
    signal,
    parse: parseJob,
  });
}

export async function cancel(jobId: string, signal?: AbortSignal): Promise<ServerResult<Job>> {
  const id = parseJobId(jobId);
  if (!id.ok) {
    return id;
  }
  log("info", "cancel", { jobId: id.data });
  return request({
    method: "POST",
    path: `/v1/jobs/${id.data}/cancel`,
    auth: true,
    signal,
    parse: parseJob,
  });
}

export async function output(
  job: string | Job,
  options: OutputOptions = {},
): Promise<ServerResult<Notes>> {
  const jobId = typeof job === "string" ? job : job.id;
  const id = parseJobId(jobId);
  if (!id.ok) {
    return id;
  }

  let current: Job | null = typeof job === "string" ? null : job;

  while (true) {
    if (!current) {
      const fetched = await read(id.data, options.signal);
      if (!fetched.ok) {
        return fetched;
      }
      current = fetched.data;
    }

    options.onJob?.(current);
    log("info", "job", {
      jobId: current.id,
      status: current.status,
      message: current.queue?.reason ?? current.error?.message,
      data: {
        pollAfterMs: current.pollAfterMs,
        title: current.output?.title,
        markdownChars: current.output?.markdown.length,
      },
    });

    if (current.status === "succeeded" && current.output) {
      log("info", "output", {
        jobId: current.id,
        message: current.output.title,
        data: { markdownChars: current.output.markdown.length },
      });
      return ok(current.output);
    }
    if (current.status === "failed") {
      return fail({
        code: "job-failed",
        message: current.error?.message ?? `Job ${current.id} failed.`,
        jobId: current.id,
        serverCode: current.error?.code,
        details: current.error,
      });
    }
    if (current.status === "cancelled") {
      return fail({
        code: "cancelled",
        message: current.error?.message ?? `Job ${current.id} was cancelled.`,
        jobId: current.id,
        serverCode: current.error?.code,
      });
    }
    if (isTerminal(current.status)) {
      return fail({
        code: "http",
        message: `Job ${current.id} ended in ${current.status} without notes.`,
        jobId: current.id,
      });
    }
    if (current.pollAfterMs <= 0) {
      return fail({
        code: "http",
        message: `Job ${current.id} is ${current.status} but pollAfterMs is ${current.pollAfterMs}.`,
        jobId: current.id,
      });
    }

    const waited = await sleep(current.pollAfterMs, options.signal);
    if (!waited.ok) {
      return waited;
    }
    current = null;
  }
}
