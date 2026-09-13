let aborted = false;

export function resetAbort() {
  aborted = false;
}

export function abortJob() {
  aborted = true;
}

export function isAborted(): boolean {
  return aborted;
}
