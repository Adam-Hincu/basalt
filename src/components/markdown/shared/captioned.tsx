import { space } from "@/constants/tokens";
import { MdCaption } from "../text/caption";
import { VStack } from "@expo/ui/swift-ui";
import { accessibilityLabel, frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdCaptioned({
  alignment = "leading",
  caption,
  label,
  children,
}: {
  alignment?: "leading" | "center";
  caption?: string;
  label?: string;
  children: ReactNode;
}) {
  return (
    <VStack
      alignment={alignment}
      spacing={space.sm}
      modifiers={[
        frame({ maxWidth: Infinity, alignment }),
        ...(label ? [accessibilityLabel(label)] : []),
      ]}
    >
      {children}
      {caption ? <MdCaption>{caption}</MdCaption> : null}
    </VStack>
  );
}
