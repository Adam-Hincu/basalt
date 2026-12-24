import type { BasaltError } from "@/api/basalt-api/types";

export type ChatProblem =
  | "stopped"
  | "failed"
  /** Broke off after the answer had begun. */
  | "cut"
  | "offline"
  | "busy"
  /** The day's limit is used up. */
  | "limit"
  /** The answer got to the size limit. */
  | "length";

const busy = new Set([
  "QUOTA_EXHAUSTED",
  "CAPACITY",
  "MODEL_UNAVAILABLE",
  "HTTP_429",
  "HTTP_503",
  "AUTH_UNAVAILABLE",
]);

/** What to tell about an error of the Basalt API. */
export function problemFromError(
  { code }: Pick<BasaltError, "code">,
  answerBegan: boolean,
): ChatProblem {
  if (code === "CANCELLED") return "stopped";
  if (code === "DAILY_LIMIT") return "limit";
  if (busy.has(code)) return "busy";
  if (answerBegan) return "cut";
  return code === "NETWORK" ? "offline" : "failed";
}
