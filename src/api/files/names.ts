/**
 * Returns the next numbered display name for a base label
 * (e.g. existing `Note 1`, `Note 3` → `Note 4`).
 */
export function nextNumberedName(
  existingNames: readonly string[],
  base: string,
): string {
  const label = base.trim();
  if (!label) {
    throw new Error("Base name cannot be empty");
  }

  const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`^${escaped} (\\d+)$`);
  let max = 0;

  for (const name of existingNames) {
    const match = pattern.exec(name);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }

  return `${label} ${max + 1}`;
}
