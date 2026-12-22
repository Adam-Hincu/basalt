import { requireNativeView } from "expo";
import type { ReactNode } from "react";

export type ZoomTransitionScopeProps = {
  /** Shared by the scope and both zoom modifiers. Generate it with `useId`. */
  id: string;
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
