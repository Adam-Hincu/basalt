import { updateBackgroundWork } from "./background";
import type { JobStatus, ProcessProgress } from "./types";
import { isJobStatus } from "./types";

type Listener = () => void;
type ProcessListeners = {
  onStatus?: (status: JobStatus) => void;
  onUploadProgress?: (progress: ProcessProgress) => void;
};

const listeners = new Set<Listener>();
let processListeners: ProcessListeners = {};

export function onJobChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function jobChanged() {
  for (const listener of listeners) {
    listener();
  }
}

export function setProcessListeners(next: ProcessListeners) {
  processListeners = next;
}

export function emitStatus(status: string) {
  if (!isJobStatus(status)) {
    return;
  }
  updateBackgroundWork(status);
  processListeners.onStatus?.(status);
}

export function emitUploadProgress(bytesSent: number, totalBytes: number) {
  if (!Number.isFinite(bytesSent) || !Number.isFinite(totalBytes) || totalBytes <= 0) {
    return;
  }
  updateBackgroundWork("UPLOADING", Math.min(100, Math.round((bytesSent / totalBytes) * 100)));
  processListeners.onUploadProgress?.({
    bytesSent: Math.max(0, bytesSent),
    totalBytes,
  });
}
