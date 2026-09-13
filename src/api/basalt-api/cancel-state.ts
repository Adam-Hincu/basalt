let cancelled = false;

export function setCancelled(value: boolean) {
  cancelled = value;
}

export function isCancelled(): boolean {
  return cancelled;
}
