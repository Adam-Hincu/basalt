import { requireNativeView } from "expo";
import type { ReactNode } from "react";

export type ZoomTransitionScopeProps = {
  /**
   * Shared with both zoom modifiers. Generate it with `useId`. Not called `id`:
   * Expo turns that into `nativeID`, and the sheet then slides up instead.
   */
  scope: string;
  children: ReactNode;
};

const NativeScope = requireNativeView<ZoomTransitionScopeProps>(
  "ZoomTransition",
  "ZoomTransitionScopeView",
);

/** Holds the SwiftUI namespace that ties a button to the sheet it opens. */
export function ZoomTransitionScope(props: ZoomTransitionScopeProps) {
  return <NativeScope {...props} />;
}
