/** Levels below this (dBFS) render as silence. */
const METERING_FLOOR_DB = -45;

/**
 * Mild curve: speech stays mid-height, loud peaks still reach near full.
 */
const METERING_CURVE = 1.15;

/**
 * Maps recorder metering (typically -160…0 dBFS) to a 0…1 visual amplitude.
 */
export function meteringToLevel(metering: number | undefined): number {
  if (metering == null || !Number.isFinite(metering)) {
    return 0;
  }

  const normalized =
    (Math.min(0, Math.max(METERING_FLOOR_DB, metering)) - METERING_FLOOR_DB) /
    -METERING_FLOOR_DB;

  return Math.pow(normalized, METERING_CURVE);
}
