import { fail, ok } from "./error";
import { preview } from "./log";
import type {
  Health,
  Job,
  JobError,
  JobStatus,
  JobUpload,
  Notes,
  ServerError,
  ServerErrorCode,
  ServerResult,
  Session,
} from "./types";
import { JOB_STATUSES } from "./types";

const JOB_ID = /^job_[a-f0-9]{32}$/;

export function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function parseJobId(value: string): ServerResult<string> {
  if (!JOB_ID.test(value)) {
    return fail({
      code: "invalid-input",
      message: `Job id "${value}" is malformed. Expected job_ followed by 32 hex characters.`,
    });
  }
  return ok(value);
}

export function parseSession(body: unknown, requestId?: string): ServerResult<Session> {
  const session = field(body, "session", requestId);
  if (!session.ok) {
    return session;
  }
  if (!isRecord(session.data)) {
    return malformed("session", session.data, requestId);
  }
  const id = text(session.data.id, "session.id", requestId);
  const token = text(session.data.token, "session.token", requestId);
  const expiresAt = text(session.data.expiresAt, "session.expiresAt", requestId);
  if (!id.ok) return id;
  if (!token.ok) return token;
  if (!expiresAt.ok) return expiresAt;
  return ok({ id: id.data, token: token.data, expiresAt: expiresAt.data });
}

export function parseHealth(body: unknown, requestId?: string): ServerResult<Health> {
  if (!isRecord(body) || body.ok !== true) {
    return malformed("health", body, requestId);
  }
  return ok({
    ok: true,
    geminiWired: body.geminiWired === true,
  });
}

export function parseJob(body: unknown, requestId?: string): ServerResult<Job> {
  const wrapped = field(body, "job", requestId);
  if (!wrapped.ok) {
    return wrapped;
  }
  return readJob(wrapped.data, requestId);
}

export function readJob(value: unknown, requestId?: string): ServerResult<Job> {
  if (!isRecord(value)) {
    return malformed("job", value, requestId);
  }

  const id = text(value.id, "job.id", requestId);
  const status = readStatus(value.status, requestId);
  const createdAt = text(value.createdAt, "job.createdAt", requestId);
  const updatedAt = text(value.updatedAt, "job.updatedAt", requestId);
  const pollAfterMs = integer(value.pollAfterMs, "job.pollAfterMs", requestId);
  const input = readInput(value.input, requestId);
  if (!id.ok) return id;
  if (!status.ok) return status;
  if (!createdAt.ok) return createdAt;
  if (!updatedAt.ok) return updatedAt;
  if (!pollAfterMs.ok) return pollAfterMs;
  if (!input.ok) return input;

  const jobId = parseJobId(id.data);
  if (!jobId.ok) {
    return fail({ ...jobId.error, requestId, details: value });
  }

  const upload = readUpload(value.upload, requestId);
  if (!upload.ok) return upload;
  const output = readNotes(value.output, requestId);
  if (!output.ok) return output;
  const error = readJobError(value.error, requestId);
  if (!error.ok) return error;
  const queue = readQueue(value.queue, requestId);
  if (!queue.ok) return queue;

  const job: Job = {
    id: jobId.data,
    status: status.data,
    createdAt: createdAt.data,
    updatedAt: updatedAt.data,
    input: input.data,
    upload: upload.data,
    output: output.data,
    error: error.data,
    queue: queue.data,
    pollAfterMs: pollAfterMs.data,
  };

  if (job.status === "succeeded" && !job.output) {
    return fail({
      code: "http",
      message: `Job ${job.id} succeeded but the response has no output.`,
      requestId,
      jobId: job.id,
      details: value,
    });
  }

  return ok(job);
}

export function parseUploaded(body: unknown): ServerResult<{ name: string; uri?: string }> {
  if (!isRecord(body)) {
    return fail({
      code: "upload",
      message: `Gemini finalize returned a non-object body: ${preview(body)}`,
      details: body,
    });
  }
  const file = isRecord(body.file) ? body.file : body;
  const name = typeof file.name === "string" ? file.name.trim() : "";
  const uri = typeof file.uri === "string" ? file.uri.trim() : "";
  if (!name) {
    return fail({
      code: "upload",
      message: `Gemini finalize is missing file.name. Body: ${preview(body)}`,
      details: body,
    });
  }
  return ok({ name, uri: uri || undefined });
}

export function parseError(body: unknown, status: number, requestId?: string): ServerError {
  const error = isRecord(body) && isRecord(body.error) ? body.error : isRecord(body) ? body : null;
  const serverCode = error && typeof error.code === "string" ? error.code : undefined;
  const message =
    error && typeof error.message === "string" && error.message.trim()
      ? error.message
      : `Server returned ${status} without an error message. Body: ${preview(body)}`;

  return {
    code: mapCode(status, serverCode),
    message,
    status,
    requestId,
    serverCode,
    details: error?.details ?? body,
  };
}

export function isTerminal(status: JobStatus): boolean {
  return status === "succeeded" || status === "failed" || status === "cancelled";
}

function field(body: unknown, key: string, requestId?: string): ServerResult<unknown> {
  if (!isRecord(body) || !(key in body)) {
    return fail({
      code: "http",
      message: `Server response is missing "${key}". Body: ${preview(body)}`,
      requestId,
      details: body,
    });
  }
  return ok(body[key]);
}

function text(value: unknown, path: string, requestId?: string): ServerResult<string> {
  if (typeof value !== "string" || !value.trim()) {
    return fail({
      code: "http",
      message: `${path} must be a non-empty string. Received ${preview(value)}`,
      requestId,
      details: value,
    });
  }
  return ok(value);
}

function integer(value: unknown, path: string, requestId?: string): ServerResult<number> {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fail({
      code: "http",
      message: `${path} must be a number. Received ${preview(value)}`,
      requestId,
      details: value,
    });
  }
  return ok(value);
}

function readStatus(value: unknown, requestId?: string): ServerResult<JobStatus> {
  if (typeof value === "string" && (JOB_STATUSES as readonly string[]).includes(value)) {
    return ok(value as JobStatus);
  }
  return fail({
    code: "http",
    message: `job.status must be one of ${JOB_STATUSES.join(", ")}. Received ${preview(value)}`,
    requestId,
    details: value,
  });
}

function readInput(
  value: unknown,
  requestId?: string,
): ServerResult<Job["input"]> {
  if (!isRecord(value)) {
    return malformed("job.input", value, requestId);
  }
  const byteSize = integer(value.byteSize, "job.input.byteSize", requestId);
  const mimeType = text(value.mimeType, "job.input.mimeType", requestId);
  if (!byteSize.ok) return byteSize;
  if (!mimeType.ok) return mimeType;
  return ok({ byteSize: byteSize.data, mimeType: mimeType.data });
}

function readUpload(value: unknown, requestId?: string): ServerResult<JobUpload | null> {
  if (value == null) {
    return ok(null);
  }
  if (!isRecord(value)) {
    return malformed("job.upload", value, requestId);
  }
  const expiresAt = text(value.expiresAt, "job.upload.expiresAt", requestId);
  if (!expiresAt.ok) return expiresAt;
  if (value.url != null && typeof value.url !== "string") {
    return malformed("job.upload.url", value.url, requestId);
  }
  if (value.headers != null && !isRecord(value.headers)) {
    return malformed("job.upload.headers", value.headers, requestId);
  }
  const headers: Record<string, string> = {};
  if (isRecord(value.headers)) {
    for (const [key, header] of Object.entries(value.headers)) {
      if (typeof header === "string") {
        headers[key] = header;
      }
    }
  }
  return ok({
    url: typeof value.url === "string" ? value.url : null,
    headers,
    expiresAt: expiresAt.data,
  });
}

function readNotes(value: unknown, requestId?: string): ServerResult<Notes | null> {
  if (value == null) {
    return ok(null);
  }
  if (!isRecord(value)) {
    return malformed("job.output", value, requestId);
  }
  const title = text(value.title, "job.output.title", requestId);
  const markdown = text(value.markdown, "job.output.markdown", requestId);
  if (!title.ok) return title;
  if (!markdown.ok) return markdown;
  return ok({ title: title.data, markdown: markdown.data });
}

function readJobError(value: unknown, requestId?: string): ServerResult<JobError | null> {
  if (value == null) {
    return ok(null);
  }
  if (!isRecord(value)) {
    return malformed("job.error", value, requestId);
  }
  const code = text(value.code, "job.error.code", requestId);
  const message = text(value.message, "job.error.message", requestId);
  if (!code.ok) return code;
  if (!message.ok) return message;
  return ok({
    code: code.data,
    message: message.data,
    details: value.details,
    stack: typeof value.stack === "string" ? value.stack : undefined,
  });
}

function readQueue(value: unknown, requestId?: string): ServerResult<Job["queue"]> {
  if (value == null) {
    return ok(null);
  }
  if (!isRecord(value)) {
    return malformed("job.queue", value, requestId);
  }
  const reason = text(value.reason, "job.queue.reason", requestId);
  if (!reason.ok) return reason;
  return ok({ reason: reason.data });
}

function malformed(path: string, value: unknown, requestId?: string): ServerResult<never> {
  return fail({
    code: "http",
    message: `${path} has an unexpected shape: ${preview(value)}`,
    requestId,
    details: value,
  });
}

function mapCode(status: number, serverCode?: string): ServerErrorCode {
  if (serverCode === "cancelled") return "cancelled";
  if (
    serverCode === "missing_app_id" ||
    serverCode === "invalid_app_id" ||
    serverCode === "missing_session" ||
    serverCode === "invalid_session" ||
    serverCode === "session_expired"
  ) {
    return "unauthorized";
  }
  if (
    serverCode === "invalid_input" ||
    serverCode === "invalid_json" ||
    serverCode === "file_too_large" ||
    serverCode === "unsupported_media_type"
  ) {
    return "invalid-input";
  }
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 400 || status === 404 || status === 409 || status === 413 || status === 415) {
    return "invalid-input";
  }
  return "http";
}
