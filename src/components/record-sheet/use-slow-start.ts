import { useEffect, useState } from "react";

/** Longer than the sheet takes to grow out of its button. */
const SLOW_MS = 800;

/**
 * Whether the microphone is taking long to start. It normally starts while the
 * sheet still grows, where swapping anything in it makes the zoom stutter.
 */
export function useSlowStart(starting: boolean) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!starting) return;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      clearTimeout(timer);
      setSlow(false);
    };
  }, [starting]);

  return starting && slow;
}
