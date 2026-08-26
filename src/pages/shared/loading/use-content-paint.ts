import { useCallback, useEffect, useRef, useState } from "react";

/** Safety net if `onAppear` never fires (off-screen or hidden host). */
const PAINT_FALLBACK_MS = 1200;

export type ContentPaint = {
  /** Mount the real content so native `onAppear` can run. */
  mountContent: boolean;
  /** Keep the activity indicator up until data is ready and content has appeared. */
  showIndicator: boolean;
  /** Attach to the content root (`List`, `ScrollView`, screen `Host`). */
  onPainted: () => void;
};

/**
 * Treats “ready” as data plus first native paint.
 *
 * Expo UI `List` is not lazy on the JS side — React mounts every row before
 * SwiftUI has drawn. Swapping the spinner off at data-ready leaves a blank
 * gap. Keep the indicator until `onAppear` (Apple’s appearance callback).
 */
export function useContentPaint(
  ready: boolean,
  resetKey?: unknown,
): ContentPaint {
  const [painted, setPainted] = useState(false);
  const snapshot = useRef({ ready, resetKey });

  if (
    snapshot.current.ready !== ready ||
    snapshot.current.resetKey !== resetKey
  ) {
    snapshot.current = { ready, resetKey };
    if (painted) {
      setPainted(false);
    }
  }

  useEffect(() => {
    if (!ready || painted) {
      return;
    }

    const timer = setTimeout(() => setPainted(true), PAINT_FALLBACK_MS);
    return () => clearTimeout(timer);
  }, [ready, painted, resetKey]);

  const onPainted = useCallback(() => {
    setPainted(true);
  }, []);

  return {
    mountContent: ready,
    showIndicator: !ready || !painted,
    onPainted,
  };
}
