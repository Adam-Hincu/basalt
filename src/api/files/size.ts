const FILE_SIZE_UNITS = ["B", "KB", "MB", "GB", "TB"] as const;

export type FileSizeUnit = (typeof FILE_SIZE_UNITS)[number];

const INTL_UNITS: Record<FileSizeUnit, string> = {
  B: "byte",
  KB: "kilobyte",
  MB: "megabyte",
  GB: "gigabyte",
  TB: "terabyte",
};

export type FormatFileSizeOptions = {
  /** Defaults to the runtime locale when omitted. */
  locale?: string;
  /** `1024` (default) for binary sizes, `1000` for SI decimal sizes. */
  base?: 1000 | 1024;
  /** Fraction digits for KB and above. Defaults to `1`. Bytes always use `0`. */
  maximumFractionDigits?: number;
};

export type FormattedFileSize = {
  bytes: number;
  value: number;
  unit: FileSizeUnit;
  /** Locale-aware display string, e.g. `1.2 MB`. */
  label: string;
};

function clampBytes(bytes: number): number {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return 0;
  }
  return bytes;
}

/**
 * Picks the best unit for a byte count and returns a rounded numeric value.
 */
export function resolveFileSize(
  bytes: number,
  options: Pick<FormatFileSizeOptions, "base" | "maximumFractionDigits"> = {},
): Omit<FormattedFileSize, "label"> & { bytes: number } {
  const safeBytes = clampBytes(bytes);
  const base = options.base ?? 1024;
  const fractionDigits = Math.max(0, options.maximumFractionDigits ?? 1);

  if (safeBytes < base) {
    return {
      bytes: safeBytes,
      value: Math.round(safeBytes),
      unit: "B",
    };
  }

  let unitIndex = 0;
  let value = safeBytes;

  while (value >= base && unitIndex < FILE_SIZE_UNITS.length - 1) {
    value /= base;
    unitIndex += 1;
  }

  const factor = 10 ** fractionDigits;
  value = Math.round(value * factor) / factor;

  // Rounding can push a value up to the next unit (e.g. 1023.95 KB → 1024 KB → 1 MB).
  if (value >= base && unitIndex < FILE_SIZE_UNITS.length - 1) {
    value = Math.round((value / base) * factor) / factor;
    unitIndex += 1;
  }

  return {
    bytes: safeBytes,
    value,
    unit: FILE_SIZE_UNITS[unitIndex],
  };
}

/** Formats a byte count as a rounded, locale-aware size string (`B` / `KB` / `MB` / `GB` / `TB`). */
export function formatFileSize(
  bytes: number,
  options: FormatFileSizeOptions = {},
): string {
  const resolved = resolveFileSize(bytes, options);
  const locale = options.locale;
  const fractionDigits =
    resolved.unit === "B" ? 0 : Math.max(0, options.maximumFractionDigits ?? 1);

  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: INTL_UNITS[resolved.unit],
    unitDisplay: "short",
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: 0,
  }).format(resolved.value);
}
