import { clipCapsule, fg, space } from "@/constants/tokens";
import { MdRail } from "../shared";
import { Rectangle } from "@expo/ui/swift-ui";
import { frame } from "@expo/ui/swift-ui/modifiers";
import type { ReactNode } from "react";

export function MdQuote({ children }: { children: ReactNode }) {
  return (
    <MdRail
      alignment="top"
      gap="md"
      bodyPadY="sm"
      rail={
        <Rectangle
          modifiers={[frame({ width: space.xs }), fg.tint, clipCapsule()]}
        />
      }
    >
      {children}
    </MdRail>
  );
}
