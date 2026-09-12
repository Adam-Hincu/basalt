export type LogLevel = "debug" | "info" | "warn" | "error";

export type LogEntry = {
  at: string;
  level: LogLevel;
  event: string;
  ms?: number;
  requestId?: string;
  jobId?: string;
  method?: string;
  path?: string;
  status?: number | string;
  message?: string;
  data?: Record<string, unknown>;
};

const MAX = 80;
const RANK: Record<LogLevel, number> = { debug: 10, info: 20, warn: 30, error: 40 };
const buffer: LogEntry[] = [];

let consoleLevel: LogLevel | "off" = typeof __DEV__ !== "undefined" && __DEV__ ? "debug" : "error";

export function logs(): readonly LogEntry[] {
  return buffer;
}

export function clearLogs(): void {
  buffer.length = 0;
}

export function setLogLevel(level: LogLevel | "off"): void {
  consoleLevel = level;
}

export function log(level: LogLevel, event: string, fields: Omit<LogEntry, "at" | "level" | "event"> = {}): void {
  const entry: LogEntry = {
    at: new Date().toISOString(),
    level,
    event,
    ...fields,
    data: fields.data ? redact(fields.data) : undefined,
  };

  buffer.push(entry);
  if (buffer.length > MAX) {
    buffer.shift();
  }

  if (consoleLevel === "off" || RANK[level] < RANK[consoleLevel]) {
    return;
  }

  const line = format(entry);
  if (level === "error") {
    console.error(line);
    return;
  }
  if (level === "warn") {
    console.warn(line);
    return;
  }
  console.log(line);
}

export function preview(value: unknown, max = 400): string {
  if (typeof value === "string") {
    return value.length > max ? `${value.slice(0, max)}…` : value;
  }
  try {
    const text = JSON.stringify(value);
    return text.length > max ? `${text.slice(0, max)}…` : text;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return `[unserializable: ${message}]`;
  }
}

export function safeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.origin}${parsed.pathname}`;
  } catch {
    return "(invalid-url)";
  }
}

function format(entry: LogEntry): string {
  const parts = [`[basalt ${entry.at.slice(11, 23)}]`, entry.level, entry.event];
  if (entry.method && entry.path) {
    parts.push(`${entry.method} ${entry.path}`);
  }
  if (entry.status !== undefined) {
    parts.push(String(entry.status));
  }
  if (entry.ms !== undefined) {
    parts.push(`${entry.ms}ms`);
  }
  if (entry.requestId) {
    parts.push(`req=${entry.requestId}`);
  }
  if (entry.jobId) {
    parts.push(`job=${entry.jobId}`);
  }
  if (entry.message) {
    parts.push(entry.message);
  }
  if (entry.data && Object.keys(entry.data).length > 0) {
    parts.push(preview(entry.data, 240));
  }
  return parts.join("  ");
}

function redact(data: Record<string, unknown>): Record<string, unknown> {
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    const name = key.toLowerCase();
    if (name.includes("token") || name.includes("authorization") || name.includes("secret")) {
      next[key] = "[redacted]";
      continue;
    }
    next[key] = value;
  }
  return next;
}
