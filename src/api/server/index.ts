import { input } from "./input";
import { output } from "./output";
import type { AudioInput, InputOptions, Notes, OutputOptions, ServerResult } from "./types";

export { input } from "./input";
export { cancel, output, read } from "./output";
export { health } from "./http";
export { clearLogs, logs, setLogLevel } from "./log";
export type { LogEntry, LogLevel } from "./log";
export { AUDIO_MIME_TYPES, JOB_STATUSES } from "./types";

export type {
  AudioInput,
  AudioMimeType,
  Health,
  InputOptions,
  Job,
  JobError,
  JobStatus,
  JobUpload,
  Notes,
  OutputOptions,
  ServerError,
  ServerErrorCode,
  ServerResult,
  Session,
} from "./types";

/** Send audio, then wait for notes. */
export async function run(
  audio: AudioInput,
  options: InputOptions & OutputOptions = {},
): Promise<ServerResult<Notes>> {
  const sent = await input(audio, options);
  if (!sent.ok) {
    return sent;
  }
  options.onJob?.(sent.data);
  return output(sent.data, options);
}
