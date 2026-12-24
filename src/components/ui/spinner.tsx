import { ProgressView } from "@expo/ui/swift-ui";
import {
  accessibilityLabel,
  progressViewStyle,
} from "@expo/ui/swift-ui/modifiers";
import type { ComponentProps } from "react";

import { defaultTint } from "../../../modules/default-tint";

type SpinnerProps = {
  /** What is loading, for VoiceOver. */
  label: string;
  /** For its place and the room around it. Never a color. */
  modifiers?: ComponentProps<typeof ProgressView>["modifiers"];
};

/** The system's spinner, in its own color whatever tint is around it. */
export function Spinner({ label, modifiers = [] }: SpinnerProps) {
  return (
    <ProgressView
      modifiers={[
        progressViewStyle("circular"),
        defaultTint(),
        accessibilityLabel(label),
        ...modifiers,
      ]}
    />
  );
}
