import { Paths } from "expo-file-system";

/** Free disk space available to the app, in bytes. */
export function availableDiskSpace(): number {
  return Paths.availableDiskSpace;
}

/** Total internal storage capacity, in bytes. */
export function totalDiskSpace(): number {
  return Paths.totalDiskSpace;
}

/** Whether at least `minBytes` of free space is available. */
export function hasEnoughDiskSpace(minBytes: number): boolean {
  if (!Number.isFinite(minBytes) || minBytes < 0) {
    return false;
  }

  const available = availableDiskSpace();
  if (!Number.isFinite(available)) {
    return false;
  }

  return available >= minBytes;
}
