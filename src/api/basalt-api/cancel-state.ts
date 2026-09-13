let epoch = 0;
let halted = false;
const jobEpochs = new Map<string, number>();

export function beginWork(): number {
  halted = false;
  epoch += 1;
  return epoch;
}

export function haltWork(): void {
  halted = true;
  epoch += 1;
}

export function bindJob(jobId: string, token: number): void {
  jobEpochs.set(jobId, token);
}

export function isCancelled(): boolean {
  return halted;
}

export function isHalted(token: number): boolean {
  return token !== epoch;
}

export function isJobHalted(jobId: string | undefined): boolean {
  if (!jobId || jobId === "pending") {
    return halted;
  }
  const token = jobEpochs.get(jobId);
  if (token === undefined) {
    return halted;
  }
  return token !== epoch;
}
