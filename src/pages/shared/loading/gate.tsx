import { ZStack } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

import { ContentLoading } from "./indicator";
import { useContentPaint } from "./use-content-paint";

export type ContentGateProps = {
  /** False until the data for `children` is available. */
  ready: boolean;
  /** Change to remount the wait (empty ↔ list, sheet presented, …). */
  resetKey?: unknown;
  label?: string;
  children: (paint: {
    onPainted: () => void;
    pending: boolean;
  }) => ReactNode;
};

/**
 * Shared loading shell: spinner while data is missing, then spinner over
 * mounting content until native `onAppear`. Callers hide content with
 * `opacity(pending ? 0 : 1)` so the list can layout without flashing.
 */
export function ContentGate({
  ready,
  resetKey,
  label,
  children,
}: ContentGateProps) {
  const { mountContent, showIndicator, onPainted } = useContentPaint(
    ready,
    resetKey,
  );

  if (!mountContent) {
    return <ContentLoading label={label} />;
  }

  return (
    <ZStack
      alignment="center"
      modifiers={[
        frame({
          maxWidth: Infinity,
          maxHeight: Infinity,
        }),
      ]}
    >
      {children({ onPainted, pending: showIndicator })}
      {showIndicator ? <ContentLoading label={label} /> : null}
    </ZStack>
  );
}
