import { startRecovery } from "./recover";

startRecovery();

export { onJobChange } from "./notify";
export { loadPersisted } from "./persist";
export { process, resumePersisted } from "./process";
export type {
  BasaltError,
  BasaltResult,
  Job,
  JobFile,
  JobResult,
  JobStatus,
  JobUsage,
  PersistedJob,
  ProcessInput,
  ProcessProgress,
} from "./types";
export { isTerminalStatus } from "./types";
